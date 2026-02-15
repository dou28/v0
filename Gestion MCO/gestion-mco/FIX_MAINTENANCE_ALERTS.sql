-- ============================================================================
-- FIX RAPIDE : Corriger fonction get_maintenance_alerts
-- ============================================================================
-- Exécute ce script dans Supabase SQL Editor
-- ============================================================================

DROP FUNCTION IF EXISTS get_maintenance_alerts(UUID);

CREATE OR REPLACE FUNCTION get_maintenance_alerts(p_organization_id UUID DEFAULT NULL)
RETURNS TABLE (
  vehicle_id UUID,
  immatriculation TEXT,
  marque TEXT,
  modele TEXT,
  km_actuel INTEGER,
  alert_type TEXT,
  alert_severity TEXT,
  message TEXT,
  km_remaining INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM (
    SELECT 
      v.id AS vehicle_id,
      v.immatriculation,
      v.marque,
      v.modele,
      v.km_actuel,
      'vidange'::TEXT AS alert_type,
      CASE 
        WHEN v.km_actuel >= v.prochaine_vidange_km THEN 'OVERDUE'
        WHEN v.km_actuel >= v.prochaine_vidange_km - 500 THEN 'WARNING'
        ELSE 'OK'
      END::TEXT AS alert_severity,
      CASE 
        WHEN v.km_actuel >= v.prochaine_vidange_km THEN 'Vidange en retard de ' || (v.km_actuel - v.prochaine_vidange_km) || ' km'
        ELSE 'Vidange dans ' || (v.prochaine_vidange_km - v.km_actuel) || ' km'
      END::TEXT AS message,
      (v.prochaine_vidange_km - v.km_actuel)::INTEGER AS km_remaining
    FROM vehicles v
    WHERE (p_organization_id IS NULL OR v.organization_id = p_organization_id)
      AND v.prochaine_vidange_km IS NOT NULL
      AND v.km_actuel >= v.prochaine_vidange_km - 500
    
    UNION ALL
    
    SELECT 
      v.id AS vehicle_id,
      v.immatriculation,
      v.marque,
      v.modele,
      v.km_actuel,
      'revision'::TEXT AS alert_type,
      CASE 
        WHEN v.km_actuel >= v.prochaine_revision_km THEN 'OVERDUE'
        WHEN v.km_actuel >= v.prochaine_revision_km - 1000 THEN 'WARNING'
        ELSE 'OK'
      END::TEXT AS alert_severity,
      CASE 
        WHEN v.km_actuel >= v.prochaine_revision_km THEN 'Révision en retard de ' || (v.km_actuel - v.prochaine_revision_km) || ' km'
        ELSE 'Révision dans ' || (v.prochaine_revision_km - v.km_actuel) || ' km'
      END::TEXT AS message,
      (v.prochaine_revision_km - v.km_actuel)::INTEGER AS km_remaining
    FROM vehicles v
    WHERE (p_organization_id IS NULL OR v.organization_id = p_organization_id)
      AND v.prochaine_revision_km IS NOT NULL
      AND v.km_actuel >= v.prochaine_revision_km - 1000
  ) alerts
  ORDER BY km_remaining ASC;
END;
$$ LANGUAGE plpgsql;

-- Vérification
DO $$
BEGIN
  RAISE NOTICE '✅ Fonction get_maintenance_alerts corrigée !';
  RAISE NOTICE 'Teste maintenant dans Telegram : "quelle est l''immatriculation de la passat"';
END $$;
