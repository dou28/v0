-- ============================================
-- CRÉATION DES TABLES POUR PLANNING & DISPATCH 2.0 (VERSION SÉCURISÉE)
-- ============================================
-- Cette version évite les erreurs si certaines tables n'existent pas encore

-- 1. Table planning_recurrences (Récurrences)
CREATE TABLE IF NOT EXISTS planning_recurrences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  client_id UUID, -- Pas de contrainte FK pour éviter les erreurs si clients n'existe pas
  client_name TEXT,
  pickup_address TEXT,
  dropoff_address TEXT,
  scheduled_time TIME,
  recurrence_pattern TEXT, -- Ex: "Lundi, Mercredi, Vendredi" ou "Tous les jours"
  color TEXT DEFAULT '#a855f7', -- Couleur pour l'affichage
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- 2. Table planning_courses (Courses planifiées)
CREATE TABLE IF NOT EXISTS planning_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  recurrence_id UUID REFERENCES planning_recurrences(id) ON DELETE SET NULL,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  client_id UUID, -- Pas de contrainte FK pour éviter les erreurs si clients n'existe pas
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  pickup_address TEXT,
  dropoff_address TEXT,
  status TEXT DEFAULT 'planned', -- 'planned', 'completed', 'no_show', 'cancelled'
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- 3. Table vehicle_usage_logs (Logs d'utilisation des véhicules)
CREATE TABLE IF NOT EXISTS vehicle_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES drivers(id) ON DELETE SET NULL,
  km_before INTEGER NOT NULL,
  km_after INTEGER NOT NULL,
  usage_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- ============================================
-- INDEX POUR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_planning_recurrences_org ON planning_recurrences(organization_id);
CREATE INDEX IF NOT EXISTS idx_planning_recurrences_client ON planning_recurrences(client_id);
CREATE INDEX IF NOT EXISTS idx_planning_recurrences_active ON planning_recurrences(is_active);

CREATE INDEX IF NOT EXISTS idx_planning_courses_org ON planning_courses(organization_id);
CREATE INDEX IF NOT EXISTS idx_planning_courses_driver ON planning_courses(driver_id);
CREATE INDEX IF NOT EXISTS idx_planning_courses_date ON planning_courses(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_planning_courses_status ON planning_courses(status);

CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_org ON vehicle_usage_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_vehicle ON vehicle_usage_logs(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_date ON vehicle_usage_logs(usage_date);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE planning_recurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE planning_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_usage_logs ENABLE ROW LEVEL SECURITY;

-- Politiques pour planning_recurrences
DROP POLICY IF EXISTS "Access planning_recurrences" ON planning_recurrences;
CREATE POLICY "Access planning_recurrences" ON planning_recurrences
  FOR ALL USING (auth.role() = 'authenticated');

-- Politiques pour planning_courses
DROP POLICY IF EXISTS "Access planning_courses" ON planning_courses;
CREATE POLICY "Access planning_courses" ON planning_courses
  FOR ALL USING (auth.role() = 'authenticated');

-- Politiques pour vehicle_usage_logs
DROP POLICY IF EXISTS "Access vehicle_usage_logs" ON vehicle_usage_logs;
CREATE POLICY "Access vehicle_usage_logs" ON vehicle_usage_logs
  FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- COMMENTAIRES
-- ============================================

COMMENT ON TABLE planning_recurrences IS 'Récurrences de courses pour le planning';
COMMENT ON TABLE planning_courses IS 'Courses planifiées dans le planning';
COMMENT ON TABLE vehicle_usage_logs IS 'Logs d''utilisation des véhicules pour suivi kilométrage';

COMMENT ON COLUMN planning_recurrences.recurrence_pattern IS 'Pattern de récurrence (ex: "Lundi, Mercredi, Vendredi")';
COMMENT ON COLUMN planning_courses.status IS 'Statut: planned, completed, no_show, cancelled';
