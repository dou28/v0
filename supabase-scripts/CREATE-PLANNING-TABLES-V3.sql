-- ============================================
-- CRÉATION DES TABLES POUR PLANNING & DISPATCH 2.0 (VERSION 3)
-- ============================================
-- Cette version vérifie et ajoute les colonnes manquantes avant d'ajouter les contraintes

-- 1. Table planning_recurrences (Récurrences)
CREATE TABLE IF NOT EXISTS planning_recurrences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  client_id UUID,
  client_name TEXT,
  pickup_address TEXT,
  dropoff_address TEXT,
  scheduled_time TIME,
  recurrence_pattern TEXT,
  color TEXT DEFAULT '#a855f7',
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

-- Ajouter toutes les colonnes manquantes à planning_recurrences
DO $$
BEGIN
  -- organization_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN organization_id UUID;
  END IF;
  
  -- client_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'client_id'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN client_id UUID;
  END IF;
  
  -- client_name
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'client_name'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN client_name TEXT;
  END IF;
  
  -- pickup_address
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'pickup_address'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN pickup_address TEXT;
  END IF;
  
  -- dropoff_address
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'dropoff_address'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN dropoff_address TEXT;
  END IF;
  
  -- scheduled_time
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'scheduled_time'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN scheduled_time TIME;
  END IF;
  
  -- recurrence_pattern
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'recurrence_pattern'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN recurrence_pattern TEXT;
  END IF;
  
  -- color
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'color'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN color TEXT DEFAULT '#a855f7';
  END IF;
  
  -- notes
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'notes'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN notes TEXT;
  END IF;
  
  -- is_active
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'is_active'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN is_active BOOLEAN DEFAULT true;
  END IF;
  
  -- updated_at
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
  
  -- created_by
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE planning_recurrences ADD COLUMN created_by UUID;
  END IF;
END $$;

-- 2. Table planning_courses (Courses planifiées)
CREATE TABLE IF NOT EXISTS planning_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recurrence_id UUID,
  driver_id UUID,
  client_id UUID,
  vehicle_id UUID,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  pickup_address TEXT,
  dropoff_address TEXT,
  status TEXT DEFAULT 'planned',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

-- Ajouter toutes les colonnes manquantes à planning_courses
DO $$
BEGIN
  -- organization_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN organization_id UUID;
  END IF;
  
  -- recurrence_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'recurrence_id'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN recurrence_id UUID;
  END IF;
  
  -- driver_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'driver_id'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN driver_id UUID;
  END IF;
  
  -- client_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'client_id'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN client_id UUID;
  END IF;
  
  -- vehicle_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'vehicle_id'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN vehicle_id UUID;
  END IF;
  
  -- scheduled_time
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'scheduled_time'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN scheduled_time TIME;
  END IF;
  
  -- pickup_address
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'pickup_address'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN pickup_address TEXT;
  END IF;
  
  -- dropoff_address
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'dropoff_address'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN dropoff_address TEXT;
  END IF;
  
  -- status
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'status'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN status TEXT DEFAULT 'planned';
  END IF;
  
  -- notes
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'notes'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN notes TEXT;
  END IF;
  
  -- updated_at
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
  
  -- created_by
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE planning_courses ADD COLUMN created_by UUID;
  END IF;
END $$;

-- 3. Table vehicle_usage_logs (Logs d'utilisation des véhicules)
CREATE TABLE IF NOT EXISTS vehicle_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID,
  driver_id UUID,
  km_before INTEGER NOT NULL,
  km_after INTEGER NOT NULL,
  usage_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID
);

-- Ajouter toutes les colonnes manquantes à vehicle_usage_logs
DO $$
BEGIN
  -- organization_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE vehicle_usage_logs ADD COLUMN organization_id UUID;
  END IF;
  
  -- vehicle_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'vehicle_id'
  ) THEN
    ALTER TABLE vehicle_usage_logs ADD COLUMN vehicle_id UUID;
  END IF;
  
  -- driver_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'driver_id'
  ) THEN
    ALTER TABLE vehicle_usage_logs ADD COLUMN driver_id UUID;
  END IF;
  
  -- notes
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'notes'
  ) THEN
    ALTER TABLE vehicle_usage_logs ADD COLUMN notes TEXT;
  END IF;
  
  -- created_by
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'created_by'
  ) THEN
    ALTER TABLE vehicle_usage_logs ADD COLUMN created_by UUID;
  END IF;
END $$;

-- ============================================
-- AJOUTER LES CONTRAINTES DE CLÉS ÉTRANGÈRES
-- (Seulement si les tables et colonnes existent)
-- ============================================

-- Contraintes pour planning_recurrences
DO $$
BEGIN
  -- Vérifier si organizations existe et si organization_id existe dans planning_recurrences
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_recurrences'
      AND column_name = 'organization_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_recurrences_organization_id_fkey'
        AND table_name = 'planning_recurrences'
      ) THEN
        ALTER TABLE planning_recurrences
        ADD CONSTRAINT planning_recurrences_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
      END IF;
    END IF;
  END IF;

  -- Vérifier si auth.users existe et ajouter la contrainte
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_recurrences'
      AND column_name = 'created_by'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_recurrences_created_by_fkey'
        AND table_name = 'planning_recurrences'
      ) THEN
        ALTER TABLE planning_recurrences
        ADD CONSTRAINT planning_recurrences_created_by_fkey
        FOREIGN KEY (created_by) REFERENCES auth.users(id);
      END IF;
    END IF;
  END IF;
END $$;

-- Contraintes pour planning_courses
DO $$
BEGIN
  -- organization_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_courses'
      AND column_name = 'organization_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_courses_organization_id_fkey'
        AND table_name = 'planning_courses'
      ) THEN
        ALTER TABLE planning_courses
        ADD CONSTRAINT planning_courses_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
      END IF;
    END IF;
  END IF;

  -- recurrence_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'planning_recurrences') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_courses'
      AND column_name = 'recurrence_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_courses_recurrence_id_fkey'
        AND table_name = 'planning_courses'
      ) THEN
        ALTER TABLE planning_courses
        ADD CONSTRAINT planning_courses_recurrence_id_fkey
        FOREIGN KEY (recurrence_id) REFERENCES planning_recurrences(id) ON DELETE SET NULL;
      END IF;
    END IF;
  END IF;

  -- driver_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'drivers') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_courses'
      AND column_name = 'driver_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_courses_driver_id_fkey'
        AND table_name = 'planning_courses'
      ) THEN
        ALTER TABLE planning_courses
        ADD CONSTRAINT planning_courses_driver_id_fkey
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL;
      END IF;
    END IF;
  END IF;

  -- vehicle_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vehicles') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_courses'
      AND column_name = 'vehicle_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_courses_vehicle_id_fkey'
        AND table_name = 'planning_courses'
      ) THEN
        ALTER TABLE planning_courses
        ADD CONSTRAINT planning_courses_vehicle_id_fkey
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL;
      END IF;
    END IF;
  END IF;

  -- created_by
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'planning_courses'
      AND column_name = 'created_by'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'planning_courses_created_by_fkey'
        AND table_name = 'planning_courses'
      ) THEN
        ALTER TABLE planning_courses
        ADD CONSTRAINT planning_courses_created_by_fkey
        FOREIGN KEY (created_by) REFERENCES auth.users(id);
      END IF;
    END IF;
  END IF;
END $$;

-- Contraintes pour vehicle_usage_logs
DO $$
BEGIN
  -- organization_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'organizations') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'vehicle_usage_logs'
      AND column_name = 'organization_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'vehicle_usage_logs_organization_id_fkey'
        AND table_name = 'vehicle_usage_logs'
      ) THEN
        ALTER TABLE vehicle_usage_logs
        ADD CONSTRAINT vehicle_usage_logs_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
      END IF;
    END IF;
  END IF;

  -- vehicle_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vehicles') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'vehicle_usage_logs'
      AND column_name = 'vehicle_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'vehicle_usage_logs_vehicle_id_fkey'
        AND table_name = 'vehicle_usage_logs'
      ) THEN
        ALTER TABLE vehicle_usage_logs
        ADD CONSTRAINT vehicle_usage_logs_vehicle_id_fkey
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE;
      END IF;
    END IF;
  END IF;

  -- driver_id
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'drivers') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'vehicle_usage_logs'
      AND column_name = 'driver_id'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'vehicle_usage_logs_driver_id_fkey'
        AND table_name = 'vehicle_usage_logs'
      ) THEN
        ALTER TABLE vehicle_usage_logs
        ADD CONSTRAINT vehicle_usage_logs_driver_id_fkey
        FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL;
      END IF;
    END IF;
  END IF;

  -- created_by
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'vehicle_usage_logs'
      AND column_name = 'created_by'
    ) THEN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'vehicle_usage_logs_created_by_fkey'
        AND table_name = 'vehicle_usage_logs'
      ) THEN
        ALTER TABLE vehicle_usage_logs
        ADD CONSTRAINT vehicle_usage_logs_created_by_fkey
        FOREIGN KEY (created_by) REFERENCES auth.users(id);
      END IF;
    END IF;
  END IF;
END $$;

-- ============================================
-- INDEX POUR PERFORMANCE
-- ============================================
-- Vérifier que les colonnes existent avant de créer les index

-- Index pour planning_recurrences
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'organization_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_recurrences_org ON planning_recurrences(organization_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'client_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_recurrences_client ON planning_recurrences(client_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_recurrences'
    AND column_name = 'is_active'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_recurrences_active ON planning_recurrences(is_active);
  END IF;
END $$;

-- Index pour planning_courses
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'organization_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_courses_org ON planning_courses(organization_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'driver_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_courses_driver ON planning_courses(driver_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'scheduled_date'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_courses_date ON planning_courses(scheduled_date);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'planning_courses'
    AND column_name = 'status'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_planning_courses_status ON planning_courses(status);
  END IF;
END $$;

-- Index pour vehicle_usage_logs
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'organization_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_org ON vehicle_usage_logs(organization_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'vehicle_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_vehicle ON vehicle_usage_logs(vehicle_id);
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'vehicle_usage_logs'
    AND column_name = 'usage_date'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_date ON vehicle_usage_logs(usage_date);
  END IF;
END $$;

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
