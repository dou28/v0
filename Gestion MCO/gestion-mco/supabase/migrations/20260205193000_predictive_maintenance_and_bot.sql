-- ============================================================================
-- Predictive maintenance + Telegram bot appointment intents + fuzzy vehicle search
-- ============================================================================

-- 0) Extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1) maintenance_logs : odometer_km
ALTER TABLE public.maintenance_logs
  ADD COLUMN IF NOT EXISTS odometer_km INTEGER;

COMMENT ON COLUMN public.maintenance_logs.odometer_km IS 'Kilométrage au moment de l''intervention (pour prédiction maintenance)';

CREATE INDEX IF NOT EXISTS idx_maintenance_logs_odometer_km ON public.maintenance_logs(odometer_km);

-- 2) vehicles : predicted next revision date
ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS next_revision_date_predicted DATE;

COMMENT ON COLUMN public.vehicles.next_revision_date_predicted IS 'Date de prochaine révision prédite (calculée à partir du km moyen)';

-- 3) Appointment intents created from Telegram
CREATE TABLE IF NOT EXISTS public.appointment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  telegram_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'telegram',
  status TEXT NOT NULL DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointment_intents_org ON public.appointment_intents(organization_id);
CREATE INDEX IF NOT EXISTS idx_appointment_intents_vehicle ON public.appointment_intents(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_appointment_intents_status ON public.appointment_intents(status);

ALTER TABLE public.appointment_intents ENABLE ROW LEVEL SECURITY;

-- No policies on purpose: only service_role (Edge Functions) should access by default.

-- 4) Fuzzy search helper (trigram) for vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_plate_number_trgm
  ON public.vehicles USING GIN (plate_number gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_vehicles_immatriculation_trgm
  ON public.vehicles USING GIN (immatriculation gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_vehicles_marque_trgm
  ON public.vehicles USING GIN (marque gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_vehicles_modele_trgm
  ON public.vehicles USING GIN (modele gin_trgm_ops);

-- 5) RPC: predict next revision date
CREATE OR REPLACE FUNCTION public.predict_next_revision_date(p_vehicle_id UUID)
RETURNS DATE
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_org UUID;
  v_current_km INTEGER;
  v_last_revision_km INTEGER;
  v_interval_km INTEGER;
  v_target_km INTEGER;
  v_avg_km_per_day NUMERIC;
  v_days NUMERIC;
  v_pred DATE;
BEGIN
  SELECT organization_id, COALESCE(km_actuel, 0), COALESCE(derniere_revision_km, 0), COALESCE(intervalle_revision_km, 0)
  INTO v_org, v_current_km, v_last_revision_km, v_interval_km
  FROM public.vehicles
  WHERE id = p_vehicle_id;

  IF v_org IS NULL THEN
    RETURN NULL;
  END IF;

  IF v_interval_km <= 0 THEN
    RETURN NULL;
  END IF;

  v_target_km := v_last_revision_km + v_interval_km;

  IF v_current_km IS NULL OR v_current_km <= 0 OR v_target_km <= v_current_km THEN
    RETURN CURRENT_DATE;
  END IF;

  -- Average km/day based on odometer_km deltas in maintenance_logs (last 120 days)
  WITH ordered AS (
    SELECT
      intervention_date,
      odometer_km,
      LAG(intervention_date) OVER (ORDER BY intervention_date) AS prev_date,
      LAG(odometer_km) OVER (ORDER BY intervention_date) AS prev_km
    FROM public.maintenance_logs
    WHERE vehicle_id = p_vehicle_id
      AND odometer_km IS NOT NULL
      AND intervention_date >= (CURRENT_DATE - INTERVAL '120 days')
  ), deltas AS (
    SELECT
      (odometer_km - prev_km) AS km_delta,
      GREATEST(EXTRACT(EPOCH FROM (intervention_date - prev_date)) / 86400.0, 0) AS day_delta
    FROM ordered
    WHERE prev_km IS NOT NULL AND prev_date IS NOT NULL
      AND odometer_km > prev_km
      AND intervention_date > prev_date
  )
  SELECT
    CASE
      WHEN SUM(day_delta) > 0 THEN SUM(km_delta) / SUM(day_delta)
      ELSE NULL
    END
  INTO v_avg_km_per_day
  FROM deltas;

  IF v_avg_km_per_day IS NULL OR v_avg_km_per_day <= 0 THEN
    RETURN NULL;
  END IF;

  v_days := (v_target_km - v_current_km) / v_avg_km_per_day;

  IF v_days < 0 THEN
    v_days := 0;
  END IF;

  v_pred := (CURRENT_DATE + CEIL(v_days) * INTERVAL '1 day')::DATE;
  RETURN v_pred;
END;
$$;

-- 6) RPC: compute + persist predicted revision date
CREATE OR REPLACE FUNCTION public.update_vehicle_predicted_revision(p_vehicle_id UUID)
RETURNS DATE
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_pred DATE;
BEGIN
  v_pred := public.predict_next_revision_date(p_vehicle_id);
  UPDATE public.vehicles
    SET next_revision_date_predicted = v_pred
  WHERE id = p_vehicle_id;
  RETURN v_pred;
END;
$$;

REVOKE ALL ON FUNCTION public.predict_next_revision_date(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_vehicle_predicted_revision(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.predict_next_revision_date(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_vehicle_predicted_revision(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.predict_next_revision_date(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_vehicle_predicted_revision(UUID) TO service_role;

-- 7) RPC: fuzzy search a vehicle (organization-scoped)
CREATE OR REPLACE FUNCTION public.search_vehicle_fuzzy(p_organization_id UUID, p_query TEXT)
RETURNS TABLE (
  id UUID,
  immatriculation TEXT,
  plate_number TEXT,
  marque TEXT,
  modele TEXT,
  controle_technique TEXT,
  date_vp TEXT,
  date_mines TEXT,
  km_actuel INTEGER,
  next_revision_date_predicted DATE,
  urgency_hint NUMERIC
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  WITH q AS (
    SELECT NULLIF(TRIM(p_query), '') AS query
  )
  SELECT
    v.id,
    v.immatriculation,
    v.plate_number,
    v.marque,
    v.modele,
    v.controle_technique,
    v.date_vp,
    v.date_mines,
    v.km_actuel,
    v.next_revision_date_predicted,
    GREATEST(
      similarity(COALESCE(v.plate_number, ''), q.query),
      similarity(COALESCE(v.immatriculation, ''), q.query),
      similarity(COALESCE(v.marque, ''), q.query),
      similarity(COALESCE(v.modele, ''), q.query)
    ) AS urgency_hint
  FROM public.vehicles v
  CROSS JOIN q
  WHERE v.organization_id = p_organization_id
    AND q.query IS NOT NULL
    AND (
      COALESCE(v.plate_number, '') % q.query
      OR COALESCE(v.immatriculation, '') % q.query
      OR COALESCE(v.marque, '') % q.query
      OR COALESCE(v.modele, '') % q.query
      OR COALESCE(v.plate_number, '') ILIKE '%' || q.query || '%'
      OR COALESCE(v.immatriculation, '') ILIKE '%' || q.query || '%'
      OR COALESCE(v.marque, '') ILIKE '%' || q.query || '%'
      OR COALESCE(v.modele, '') ILIKE '%' || q.query || '%'
    )
  ORDER BY urgency_hint DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.search_vehicle_fuzzy(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_vehicle_fuzzy(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_vehicle_fuzzy(UUID, TEXT) TO service_role;
