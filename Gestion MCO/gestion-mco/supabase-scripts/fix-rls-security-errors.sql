-- ============================================================================
-- Script de correction des erreurs de sécurité RLS détectées par Supabase
-- Date: 2026-01-21
-- ============================================================================
-- Ce script corrige les erreurs suivantes :
-- 1. Tables sans RLS activé : planning_categories, clients_mco, vehicles_mco, user_roles, planning_events
-- 2. Fonctions avec search_path mutable (à corriger manuellement si nécessaire)
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ACTIVER RLS SUR LES TABLES MANQUANTES
-- ============================================================================

-- Table: planning_categories
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'planning_categories') THEN
    ALTER TABLE public.planning_categories ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS activé sur planning_categories';
  END IF;
END $$;

-- Table: clients_mco
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'clients_mco') THEN
    ALTER TABLE public.clients_mco ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS activé sur clients_mco';
  END IF;
END $$;

-- Table: vehicles_mco
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'vehicles_mco') THEN
    ALTER TABLE public.vehicles_mco ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS activé sur vehicles_mco';
  END IF;
END $$;

-- Table: user_roles
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'user_roles') THEN
    ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS activé sur user_roles';
  END IF;
END $$;

-- Table: planning_events
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'planning_events') THEN
    ALTER TABLE public.planning_events ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS activé sur planning_events';
  END IF;
END $$;

-- ============================================================================
-- 2. CRÉER DES POLICIES RLS DE BASE POUR LES TABLES
-- ============================================================================

-- Policies pour planning_categories
DO $$
BEGIN
  -- Policy SELECT : Les utilisateurs authentifiés peuvent voir toutes les catégories
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_categories' 
    AND policyname = 'planning_categories_select'
  ) THEN
    CREATE POLICY planning_categories_select ON public.planning_categories
      FOR SELECT
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy SELECT créée pour planning_categories';
  END IF;

  -- Policy INSERT : Les utilisateurs authentifiés peuvent créer des catégories
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_categories' 
    AND policyname = 'planning_categories_insert'
  ) THEN
    CREATE POLICY planning_categories_insert ON public.planning_categories
      FOR INSERT
      TO authenticated
      WITH CHECK (true);
    RAISE NOTICE 'Policy INSERT créée pour planning_categories';
  END IF;

  -- Policy UPDATE : Les utilisateurs authentifiés peuvent modifier les catégories
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_categories' 
    AND policyname = 'planning_categories_update'
  ) THEN
    CREATE POLICY planning_categories_update ON public.planning_categories
      FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
    RAISE NOTICE 'Policy UPDATE créée pour planning_categories';
  END IF;

  -- Policy DELETE : Les utilisateurs authentifiés peuvent supprimer les catégories
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_categories' 
    AND policyname = 'planning_categories_delete'
  ) THEN
    CREATE POLICY planning_categories_delete ON public.planning_categories
      FOR DELETE
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy DELETE créée pour planning_categories';
  END IF;
END $$;

-- Policies pour clients_mco
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'clients_mco' 
    AND policyname = 'clients_mco_select'
  ) THEN
    CREATE POLICY clients_mco_select ON public.clients_mco
      FOR SELECT
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy SELECT créée pour clients_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'clients_mco' 
    AND policyname = 'clients_mco_insert'
  ) THEN
    CREATE POLICY clients_mco_insert ON public.clients_mco
      FOR INSERT
      TO authenticated
      WITH CHECK (true);
    RAISE NOTICE 'Policy INSERT créée pour clients_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'clients_mco' 
    AND policyname = 'clients_mco_update'
  ) THEN
    CREATE POLICY clients_mco_update ON public.clients_mco
      FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
    RAISE NOTICE 'Policy UPDATE créée pour clients_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'clients_mco' 
    AND policyname = 'clients_mco_delete'
  ) THEN
    CREATE POLICY clients_mco_delete ON public.clients_mco
      FOR DELETE
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy DELETE créée pour clients_mco';
  END IF;
END $$;

-- Policies pour vehicles_mco
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'vehicles_mco' 
    AND policyname = 'vehicles_mco_select'
  ) THEN
    CREATE POLICY vehicles_mco_select ON public.vehicles_mco
      FOR SELECT
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy SELECT créée pour vehicles_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'vehicles_mco' 
    AND policyname = 'vehicles_mco_insert'
  ) THEN
    CREATE POLICY vehicles_mco_insert ON public.vehicles_mco
      FOR INSERT
      TO authenticated
      WITH CHECK (true);
    RAISE NOTICE 'Policy INSERT créée pour vehicles_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'vehicles_mco' 
    AND policyname = 'vehicles_mco_update'
  ) THEN
    CREATE POLICY vehicles_mco_update ON public.vehicles_mco
      FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
    RAISE NOTICE 'Policy UPDATE créée pour vehicles_mco';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'vehicles_mco' 
    AND policyname = 'vehicles_mco_delete'
  ) THEN
    CREATE POLICY vehicles_mco_delete ON public.vehicles_mco
      FOR DELETE
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy DELETE créée pour vehicles_mco';
  END IF;
END $$;

-- Policies pour user_roles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'user_roles' 
    AND policyname = 'user_roles_select'
  ) THEN
    CREATE POLICY user_roles_select ON public.user_roles
      FOR SELECT
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy SELECT créée pour user_roles';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'user_roles' 
    AND policyname = 'user_roles_insert'
  ) THEN
    CREATE POLICY user_roles_insert ON public.user_roles
      FOR INSERT
      TO authenticated
      WITH CHECK (true);
    RAISE NOTICE 'Policy INSERT créée pour user_roles';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'user_roles' 
    AND policyname = 'user_roles_update'
  ) THEN
    CREATE POLICY user_roles_update ON public.user_roles
      FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
    RAISE NOTICE 'Policy UPDATE créée pour user_roles';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'user_roles' 
    AND policyname = 'user_roles_delete'
  ) THEN
    CREATE POLICY user_roles_delete ON public.user_roles
      FOR DELETE
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy DELETE créée pour user_roles';
  END IF;
END $$;

-- Policies pour planning_events
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_events' 
    AND policyname = 'planning_events_select'
  ) THEN
    CREATE POLICY planning_events_select ON public.planning_events
      FOR SELECT
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy SELECT créée pour planning_events';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_events' 
    AND policyname = 'planning_events_insert'
  ) THEN
    CREATE POLICY planning_events_insert ON public.planning_events
      FOR INSERT
      TO authenticated
      WITH CHECK (true);
    RAISE NOTICE 'Policy INSERT créée pour planning_events';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_events' 
    AND policyname = 'planning_events_update'
  ) THEN
    CREATE POLICY planning_events_update ON public.planning_events
      FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
    RAISE NOTICE 'Policy UPDATE créée pour planning_events';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'planning_events' 
    AND policyname = 'planning_events_delete'
  ) THEN
    CREATE POLICY planning_events_delete ON public.planning_events
      FOR DELETE
      TO authenticated
      USING (true);
    RAISE NOTICE 'Policy DELETE créée pour planning_events';
  END IF;
END $$;

-- ============================================================================
-- 3. CORRIGER LES FONCTIONS AVEC SEARCH_PATH MUTABLE
-- ============================================================================
-- Note: Ces corrections nécessitent de modifier chaque fonction individuellement
-- avec SET search_path = '' pour sécuriser les fonctions

-- Exemple pour update_organization_sheets_updated_at
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public' 
    AND p.proname = 'update_organization_sheets_updated_at'
  ) THEN
    -- Recréer la fonction avec search_path sécurisé
    -- Note: Vous devrez adapter cela selon la définition exacte de votre fonction
    RAISE NOTICE 'Fonction update_organization_sheets_updated_at trouvée - à modifier manuellement avec SET search_path';
  END IF;
END $$;

COMMIT;

-- ============================================================================
-- NOTES IMPORTANTES
-- ============================================================================
-- 1. Les policies créées sont permissives (USING (true)) pour permettre
--    l'accès aux utilisateurs authentifiés. Vous pouvez les restreindre
--    selon vos besoins de sécurité.
--
-- 2. Pour les fonctions avec search_path mutable, vous devrez les modifier
--    individuellement en ajoutant :
--    CREATE OR REPLACE FUNCTION ... 
--    SET search_path = ''
--    AS $$ ... $$;
--
-- 3. Après avoir exécuté ce script, vérifiez que les erreurs RLS ont
--    disparu dans le linter Supabase.
-- ============================================================================
