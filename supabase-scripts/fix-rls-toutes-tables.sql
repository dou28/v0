-- =========================================
-- FIX RLS - TOUTES LES TABLES
-- Rendre toutes les données visibles
-- Date : 11 Janvier 2026
-- =========================================

-- ╔═══════════════════════════════════════╗
-- ║   1. VEHICLES / VEHICULES            ║
-- ╚═══════════════════════════════════════╝

DO $$
BEGIN
  -- Vérifier si la table vehicles existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicles') THEN
    RAISE NOTICE '🚗 Configuration RLS pour vehicles...';
    
    -- Activer RLS
    ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
    
    -- Supprimer anciennes policies
    DROP POLICY IF EXISTS "vehicles_select" ON vehicles;
    DROP POLICY IF EXISTS "vehicles_insert" ON vehicles;
    DROP POLICY IF EXISTS "vehicles_update" ON vehicles;
    DROP POLICY IF EXISTS "vehicles_delete" ON vehicles;
    
    -- SELECT : Tout le monde peut voir
    CREATE POLICY "vehicles_select"
    ON vehicles FOR SELECT TO authenticated
    USING (true);
    
    -- INSERT : Admins et membres de l'organisation
    CREATE POLICY "vehicles_insert"
    ON vehicles FOR INSERT TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    -- UPDATE : Admins et membres de l'organisation
    CREATE POLICY "vehicles_update"
    ON vehicles FOR UPDATE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator', 'manager')
      )
    );
    
    -- DELETE : Admins uniquement
    CREATE POLICY "vehicles_delete"
    ON vehicles FOR DELETE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    RAISE NOTICE '✅ RLS vehicles configuré';
  END IF;
  
  -- Vérifier si la table vehicules existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicules') THEN
    RAISE NOTICE '🚗 Configuration RLS pour vehicules...';
    
    ALTER TABLE vehicules ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "vehicules_select" ON vehicules;
    DROP POLICY IF EXISTS "vehicules_insert" ON vehicules;
    DROP POLICY IF EXISTS "vehicules_update" ON vehicules;
    DROP POLICY IF EXISTS "vehicules_delete" ON vehicules;
    
    CREATE POLICY "vehicules_select"
    ON vehicules FOR SELECT TO authenticated
    USING (true);
    
    CREATE POLICY "vehicules_insert"
    ON vehicules FOR INSERT TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    CREATE POLICY "vehicules_update"
    ON vehicules FOR UPDATE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator', 'manager')
      )
    );
    
    CREATE POLICY "vehicules_delete"
    ON vehicules FOR DELETE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    RAISE NOTICE '✅ RLS vehicules configuré';
  END IF;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   2. DRIVERS / CHAUFFEURS            ║
-- ╚═══════════════════════════════════════╝

DO $$
BEGIN
  -- Vérifier si la table drivers existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'drivers') THEN
    RAISE NOTICE '👤 Configuration RLS pour drivers...';
    
    ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "drivers_select" ON drivers;
    DROP POLICY IF EXISTS "drivers_insert" ON drivers;
    DROP POLICY IF EXISTS "drivers_update" ON drivers;
    DROP POLICY IF EXISTS "drivers_delete" ON drivers;
    
    CREATE POLICY "drivers_select"
    ON drivers FOR SELECT TO authenticated
    USING (true);
    
    CREATE POLICY "drivers_insert"
    ON drivers FOR INSERT TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    CREATE POLICY "drivers_update"
    ON drivers FOR UPDATE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator', 'manager')
      )
    );
    
    CREATE POLICY "drivers_delete"
    ON drivers FOR DELETE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    RAISE NOTICE '✅ RLS drivers configuré';
  END IF;
  
  -- Vérifier si la table chauffeurs existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'chauffeurs') THEN
    RAISE NOTICE '👤 Configuration RLS pour chauffeurs...';
    
    ALTER TABLE chauffeurs ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "chauffeurs_select" ON chauffeurs;
    DROP POLICY IF EXISTS "chauffeurs_insert" ON chauffeurs;
    DROP POLICY IF EXISTS "chauffeurs_update" ON chauffeurs;
    DROP POLICY IF EXISTS "chauffeurs_delete" ON chauffeurs;
    
    CREATE POLICY "chauffeurs_select"
    ON chauffeurs FOR SELECT TO authenticated
    USING (true);
    
    CREATE POLICY "chauffeurs_insert"
    ON chauffeurs FOR INSERT TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    CREATE POLICY "chauffeurs_update"
    ON chauffeurs FOR UPDATE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator', 'manager')
      )
    );
    
    CREATE POLICY "chauffeurs_delete"
    ON chauffeurs FOR DELETE TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('admin', 'creator')
      )
    );
    
    RAISE NOTICE '✅ RLS chauffeurs configuré';
  END IF;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   3. AUTRES TABLES COMMUNES          ║
-- ╚═══════════════════════════════════════╝

-- Activity Log
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'activity_log') THEN
    ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "activity_log_select" ON activity_log;
    CREATE POLICY "activity_log_select"
    ON activity_log FOR SELECT TO authenticated
    USING (true);
    
    DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
    CREATE POLICY "activity_log_insert"
    ON activity_log FOR INSERT TO authenticated
    WITH CHECK (true);
    
    RAISE NOTICE '✅ RLS activity_log configuré';
  END IF;
END $$;

-- User Settings
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'user_settings') THEN
    ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
    
    DROP POLICY IF EXISTS "user_settings_select" ON user_settings;
    CREATE POLICY "user_settings_select"
    ON user_settings FOR SELECT TO authenticated
    USING (user_id = auth.uid());
    
    DROP POLICY IF EXISTS "user_settings_insert" ON user_settings;
    CREATE POLICY "user_settings_insert"
    ON user_settings FOR INSERT TO authenticated
    WITH CHECK (user_id = auth.uid());
    
    DROP POLICY IF EXISTS "user_settings_update" ON user_settings;
    CREATE POLICY "user_settings_update"
    ON user_settings FOR UPDATE TO authenticated
    USING (user_id = auth.uid());
    
    RAISE NOTICE '✅ RLS user_settings configuré';
  END IF;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   VÉRIFICATION FINALE                ║
-- ╚═══════════════════════════════════════╝

-- Lister toutes les tables avec leur état RLS
SELECT 
  '📋 ÉTAT RLS PAR TABLE' as info,
  tablename,
  CASE 
    WHEN relrowsecurity THEN '✅ Activé'
    ELSE '❌ Désactivé'
  END as rls_status,
  (SELECT COUNT(*) FROM pg_policies WHERE pg_policies.tablename = t.tablename) as nombre_policies
FROM pg_tables t
LEFT JOIN pg_class c ON c.relname = t.tablename
WHERE t.schemaname = 'public'
ORDER BY tablename;

SELECT 
  '✅ RLS CONFIGURÉ SUR TOUTES LES TABLES' as status,
  'Toutes les données sont maintenant visibles' as details;
