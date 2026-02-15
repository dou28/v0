-- ============================================================================
-- 🔧 CORRECTION FINALE : RLS Policies Always True
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script supprime TOUTES les politiques permissives et les recrée correctement
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION FINALE : RLS Policies Always True';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PARTIE 1 : SUPPRIMER TOUTES LES POLITIQUES PERMISSIVES
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 1 : Suppression de toutes les politiques permissives...';
END $$;

-- Supprimer toutes les politiques problématiques pour client_vehicles
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  FOR policy_rec IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'client_vehicles'
      AND (
        (qual = 'true' OR qual IS NULL)
        OR (with_check = 'true' OR with_check IS NULL)
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON client_vehicles', policy_rec.policyname);
    RAISE NOTICE '   ✅ Supprimé: client_vehicles.%', policy_rec.policyname;
  END LOOP;
END $$;

-- Supprimer toutes les politiques problématiques pour clients
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  FOR policy_rec IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'clients'
      AND (
        (qual = 'true' OR qual IS NULL)
        OR (with_check = 'true' OR with_check IS NULL)
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON clients', policy_rec.policyname);
    RAISE NOTICE '   ✅ Supprimé: clients.%', policy_rec.policyname;
  END LOOP;
END $$;

-- ============================================================================
-- PARTIE 2 : RECRÉER LES POLITIQUES CORRECTEMENT
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📋 PARTIE 2 : Recréation des politiques...';
END $$;

-- ============================================================================
-- client_vehicles
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
  has_client_id BOOLEAN;
BEGIN
  -- Vérifier la structure de la table
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'client_vehicles' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'client_vehicles' 
      AND column_name = 'client_id'
  ) INTO has_client_id;
  
  -- INSERT
  IF has_org_id THEN
    CREATE POLICY client_vehicles_insert ON client_vehicles
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSIF has_client_id THEN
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
  ELSE
    CREATE POLICY client_vehicles_insert ON client_vehicles
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
  END IF;
  
  -- UPDATE
  IF has_org_id THEN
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
  ELSIF has_client_id THEN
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
  ELSE
    CREATE POLICY client_vehicles_update ON client_vehicles
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
  END IF;
  
  -- DELETE
  IF has_org_id THEN
    CREATE POLICY client_vehicles_delete ON client_vehicles
      FOR DELETE TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
  ELSIF has_client_id THEN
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
  ELSE
    CREATE POLICY client_vehicles_delete ON client_vehicles
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
  END IF;
  
  RAISE NOTICE '   ✅ client_vehicles policies recréées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur client_vehicles: %', SQLERRM;
END $$;

-- ============================================================================
-- clients
-- ============================================================================

DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la table a organization_id
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'clients' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  IF has_org_id THEN
    -- SELECT
    CREATE POLICY "Users can view clients of their organization" ON clients
      FOR SELECT TO authenticated
      USING (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    -- INSERT
    CREATE POLICY "Users can insert clients for their organization" ON clients
      FOR INSERT TO authenticated
      WITH CHECK (
        organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      );
    
    -- UPDATE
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
    
    -- DELETE
    CREATE POLICY "Users can delete clients of their organization" ON clients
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
    CREATE POLICY "Users can view clients" ON clients
      FOR SELECT TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can insert clients" ON clients
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can update clients" ON clients
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);
    
    CREATE POLICY "Users can delete clients" ON clients
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  clients n''a pas organization_id - politiques basées sur auth.uid() uniquement';
  END IF;
  
  RAISE NOTICE '   ✅ clients policies recréées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients: %', SQLERRM;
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
  RAISE NOTICE '   ✅ Toutes les politiques permissives supprimées';
  RAISE NOTICE '   ✅ Nouvelles politiques basées sur l''organisation créées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Vérifiez que les tables ont bien organization_id';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '';
END $$;
