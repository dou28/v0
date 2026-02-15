-- ============================================================================
-- 🔧 CORRECTION DIRECTE : Politiques client_vehicles et clients
-- ============================================================================
-- Date: 21 janvier 2026
-- Script simple et direct pour corriger les politiques permissives
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION DIRECTE : client_vehicles et clients';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- client_vehicles : Supprimer TOUTES les politiques et recréer
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Correction client_vehicles...';
END $$;

-- Supprimer toutes les politiques existantes
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  FOR policy_rec IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'client_vehicles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON client_vehicles', policy_rec.policyname);
  END LOOP;
END $$;

-- Vérifier si clients.organization_id existe et recréer les politiques
DO $$
DECLARE
  clients_has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la colonne organization_id existe dans clients
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'clients' 
      AND column_name = 'organization_id'
  ) INTO clients_has_org_id;
  
  IF clients_has_org_id THEN
    -- Si clients.organization_id existe, utiliser des politiques basées sur l'organisation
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
    
    RAISE NOTICE '   ✅ client_vehicles policies recréées (via clients.organization_id)';
  ELSE
    -- Si clients.organization_id n'existe pas, utiliser un fallback basé sur auth.uid()
    -- Note: Moins sécurisé mais nécessaire si la colonne n'existe pas
    CREATE POLICY client_vehicles_insert ON client_vehicles
      FOR INSERT TO authenticated
      WITH CHECK ((select auth.uid()) IS NOT NULL);

    CREATE POLICY client_vehicles_update ON client_vehicles
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) IS NOT NULL)
      WITH CHECK ((select auth.uid()) IS NOT NULL);

    CREATE POLICY client_vehicles_delete ON client_vehicles
      FOR DELETE TO authenticated
      USING ((select auth.uid()) IS NOT NULL);
    
    RAISE WARNING '   ⚠️  clients n''a pas organization_id - politiques client_vehicles basées sur auth.uid() uniquement';
    RAISE WARNING '   ⚠️  RECOMMANDATION : Ajoutez la colonne organization_id à la table clients';
  END IF;
END $$;

-- ============================================================================
-- clients : Supprimer TOUTES les politiques et recréer
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Correction clients...';
END $$;

-- Supprimer toutes les politiques existantes
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  FOR policy_rec IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON clients', policy_rec.policyname);
  END LOOP;
END $$;

-- Vérifier si organization_id existe et recréer les politiques
DO $$
DECLARE
  has_org_id BOOLEAN;
BEGIN
  -- Vérifier si la colonne organization_id existe
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'clients' 
      AND column_name = 'organization_id'
  ) INTO has_org_id;
  
  IF has_org_id THEN
    -- Si organization_id existe, utiliser des politiques basées sur l'organisation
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
    
    RAISE NOTICE '   ✅ clients policies recréées (avec organization_id)';
  ELSE
    -- Si organization_id n'existe pas, utiliser un fallback basé sur auth.uid()
    -- Note: Moins sécurisé mais nécessaire si la colonne n'existe pas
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
    RAISE WARNING '   ⚠️  RECOMMANDATION : Ajoutez la colonne organization_id à la table clients';
  END IF;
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
  RAISE NOTICE '   ✅ client_vehicles : politiques recréées';
  RAISE NOTICE '   ✅ clients : politiques recréées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Le script vérifie automatiquement si organization_id existe';
  RAISE NOTICE '   - Si organization_id n''existe pas, des politiques basées sur auth.uid() sont créées';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '';
  RAISE NOTICE '💡 RECOMMANDATION :';
  RAISE NOTICE '   - Si vous voyez des warnings, ajoutez organization_id aux tables si nécessaire';
  RAISE NOTICE '';
END $$;
