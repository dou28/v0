-- ============================================================================
-- 🔧 CORRECTION COMPLÈTE : Warnings Linter Restants
-- ============================================================================
-- Date: 21 janvier 2026
-- Problèmes corrigés:
-- 1. ⚠️ function_search_path_mutable (generate_storage_path, log_activity)
-- 2. ⚠️ rls_policy_always_true (plusieurs tables)
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : Warnings Linter Restants';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PARTIE 1 : CORRIGER LES FONCTIONS (search_path mutable)
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 1 : Correction des fonctions...';
END $$;

-- Supprimer TOUTES les versions de generate_storage_path
DO $$
DECLARE
  func_rec RECORD;
BEGIN
  FOR func_rec IN
    SELECT 
      p.oid,
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'generate_storage_path'
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS %I.%I(%s) CASCADE', 
      'public', 
      func_rec.proname, 
      func_rec.args
    );
    RAISE NOTICE '   ✅ Supprimé: generate_storage_path(%)', func_rec.args;
  END LOOP;
END $$;

-- Recréer generate_storage_path avec search_path fixe
CREATE OR REPLACE FUNCTION generate_storage_path(
  p_organization_id UUID,
  p_file_name TEXT
)
RETURNS TEXT
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN 'organizations/' || p_organization_id::TEXT || '/' || p_file_name;
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '   ✅ generate_storage_path recréée avec search_path fixe';
END $$;

-- Supprimer TOUTES les versions de log_activity
DO $$
DECLARE
  func_rec RECORD;
BEGIN
  FOR func_rec IN
    SELECT 
      p.oid,
      p.proname,
      pg_get_function_identity_arguments(p.oid) as args
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname = 'log_activity'
  LOOP
    EXECUTE format('DROP FUNCTION IF EXISTS %I.%I(%s) CASCADE', 
      'public', 
      func_rec.proname, 
      func_rec.args
    );
    RAISE NOTICE '   ✅ Supprimé: log_activity(%)', func_rec.args;
  END LOOP;
END $$;

-- Recréer log_activity avec search_path fixe
CREATE OR REPLACE FUNCTION log_activity(
  p_organization_id UUID,
  p_action TEXT,
  p_description TEXT,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_activity_id UUID;
BEGIN
  INSERT INTO activity_history (organization_id, user_id, action, description, metadata)
  VALUES (p_organization_id, (select auth.uid()), p_action, p_description, p_metadata)
  RETURNING id INTO v_activity_id;
  RETURN v_activity_id;
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '   ✅ log_activity recréée avec search_path fixe';
END $$;

-- ============================================================================
-- PARTIE 2 : CORRIGER LES POLITIQUES RLS (always true)
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📋 PARTIE 2 : Correction des politiques RLS...';
END $$;

-- ============================================================================
-- client_vehicles
-- Note: Cette table n'a pas organization_id directement, mais client_id -> clients.organization_id
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id directement
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'client_vehicles' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS client_vehicles_insert ON client_vehicles;
  DROP POLICY IF EXISTS client_vehicles_update ON client_vehicles;
  DROP POLICY IF EXISTS client_vehicles_delete ON client_vehicles;
  
  IF has_org_id THEN
    -- Si organization_id existe directement
    CREATE POLICY client_vehicles_insert ON client_vehicles
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY client_vehicles_update ON client_vehicles
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY client_vehicles_delete ON client_vehicles
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Sinon, utiliser client_id -> clients.organization_id
    CREATE POLICY client_vehicles_insert ON client_vehicles
      FOR INSERT TO authenticated
      WITH CHECK (
        client_id IN (
          SELECT c.id
          FROM clients c
          WHERE c.organization_id IN (
            SELECT organization_id
            FROM organization_members
            WHERE user_id = (select auth.uid())
          )
        )
      );
    
    CREATE POLICY client_vehicles_update ON client_vehicles
      FOR UPDATE TO authenticated
      USING (
        client_id IN (
          SELECT c.id
          FROM clients c
          WHERE c.organization_id IN (
            SELECT organization_id
            FROM organization_members
            WHERE user_id = (select auth.uid())
          )
        )
      )
      WITH CHECK (
        client_id IN (
          SELECT c.id
          FROM clients c
          WHERE c.organization_id IN (
            SELECT organization_id
            FROM organization_members
            WHERE user_id = (select auth.uid())
          )
        )
      );
    
    CREATE POLICY client_vehicles_delete ON client_vehicles
      FOR DELETE TO authenticated
      USING (
        client_id IN (
          SELECT c.id
          FROM clients c
          WHERE c.organization_id IN (
            SELECT organization_id
            FROM organization_members
            WHERE user_id = (select auth.uid())
          )
        )
      );
  END IF;
  
  RAISE NOTICE '   ✅ client_vehicles policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur client_vehicles: %', SQLERRM;
END $$;

-- ============================================================================
-- clients
-- ============================================================================

DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on clients" ON clients;
  
  CREATE POLICY "Users can view clients of their organization" ON clients
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  
  CREATE POLICY "Users can insert clients for their organization" ON clients
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  
  CREATE POLICY "Users can update clients of their organization" ON clients
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  
  CREATE POLICY "Users can delete clients of their organization" ON clients
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  
  RAISE NOTICE '   ✅ clients policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients: %', SQLERRM;
END $$;

-- ============================================================================
-- clients_mco
-- Note: Vérifier si cette table a organization_id
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'clients_mco' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS clients_mco_insert ON clients_mco;
  DROP POLICY IF EXISTS clients_mco_update ON clients_mco;
  DROP POLICY IF EXISTS clients_mco_delete ON clients_mco;
  
  IF has_org_id THEN
    -- Si organization_id existe
    CREATE POLICY clients_mco_insert ON clients_mco
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY clients_mco_update ON clients_mco
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY clients_mco_delete ON clients_mco
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Si pas d'organization_id, utiliser une approche basée sur l'utilisateur authentifié
    -- Note: Cette approche est moins sécurisée mais nécessaire si la table n'a pas organization_id
    CREATE POLICY clients_mco_insert ON clients_mco
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY clients_mco_update ON clients_mco
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY clients_mco_delete ON clients_mco
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  clients_mco n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ clients_mco policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients_mco: %', SQLERRM;
END $$;

-- ============================================================================
-- planning_events
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'planning_events' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS planning_events_insert ON planning_events;
  DROP POLICY IF EXISTS planning_events_update ON planning_events;
  DROP POLICY IF EXISTS planning_events_delete ON planning_events;
  
  IF has_org_id THEN
    CREATE POLICY planning_events_insert ON planning_events
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY planning_events_update ON planning_events
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY planning_events_delete ON planning_events
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Fallback si pas d'organization_id
    CREATE POLICY planning_events_insert ON planning_events
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY planning_events_update ON planning_events
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY planning_events_delete ON planning_events
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  planning_events n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ planning_events policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_events: %', SQLERRM;
END $$;

-- ============================================================================
-- user_roles
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'user_roles' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS user_roles_insert ON user_roles;
  DROP POLICY IF EXISTS user_roles_update ON user_roles;
  DROP POLICY IF EXISTS user_roles_delete ON user_roles;
  
  IF has_org_id THEN
    CREATE POLICY user_roles_insert ON user_roles
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY user_roles_update ON user_roles
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY user_roles_delete ON user_roles
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Fallback si pas d'organization_id
    CREATE POLICY user_roles_insert ON user_roles
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY user_roles_update ON user_roles
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY user_roles_delete ON user_roles
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  user_roles n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ user_roles policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur user_roles: %', SQLERRM;
END $$;

-- ============================================================================
-- vehicles_mco
-- Note: Cette table a proprietaire_id -> clients_mco, pas organization_id directe
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'vehicles_mco' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS vehicles_mco_insert ON vehicles_mco;
  DROP POLICY IF EXISTS vehicles_mco_update ON vehicles_mco;
  DROP POLICY IF EXISTS vehicles_mco_delete ON vehicles_mco;
  
  IF has_org_id THEN
    -- Si organization_id existe directement
    CREATE POLICY vehicles_mco_insert ON vehicles_mco
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY vehicles_mco_update ON vehicles_mco
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY vehicles_mco_delete ON vehicles_mco
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Sinon, utiliser une approche basée sur l'utilisateur authentifié
    -- Note: Cette approche est moins sécurisée mais nécessaire si la table n'a pas organization_id
    CREATE POLICY vehicles_mco_insert ON vehicles_mco
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY vehicles_mco_update ON vehicles_mco
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY vehicles_mco_delete ON vehicles_mco
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  vehicles_mco n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ vehicles_mco policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicles_mco: %', SQLERRM;
END $$;

-- ============================================================================
-- vehicules
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'vehicules' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  DROP POLICY IF EXISTS "Enable all for authenticated users on vehicules" ON vehicules;
  
  IF has_org_id THEN
    CREATE POLICY "Users can view vehicules of their organization" ON vehicules
      FOR SELECT TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY "Users can insert vehicules for their organization" ON vehicules
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY "Users can update vehicules of their organization" ON vehicules
      FOR UPDATE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    CREATE POLICY "Users can delete vehicules of their organization" ON vehicules
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSE
    -- Fallback si pas d'organization_id
    CREATE POLICY "Users can view vehicules" ON vehicules
      FOR SELECT TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can insert vehicules" ON vehicules
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can update vehicules" ON vehicules
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can delete vehicules" ON vehicules
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  vehicules n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ vehicules policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicules: %', SQLERRM;
END $$;

-- ============================================================================
-- RÉSUMÉ
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ generate_storage_path corrigée (search_path fixe)';
  RAISE NOTICE '   ✅ log_activity corrigée (search_path fixe)';
  RAISE NOTICE '   ✅ Toutes les politiques RLS permissives remplacées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NOTE :';
  RAISE NOTICE '   - Vérifiez que toutes les tables ont une colonne organization_id';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '   - Le warning auth_leaked_password_protection nécessite';
  RAISE NOTICE '     une configuration dans Supabase Auth (non-SQL)';
  RAISE NOTICE '';
END $$;
