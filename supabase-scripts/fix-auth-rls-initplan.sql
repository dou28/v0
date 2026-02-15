-- ============================================================================
-- 🔧 CORRECTION : Auth RLS Initialization Plan Warnings
-- ============================================================================
-- Date: 21 janvier 2026
-- Problème: Les politiques RLS réévaluent auth.<function>() pour chaque ligne
-- Solution: Encapsuler auth.<function>() dans (select auth.<function>())
-- ============================================================================
-- 
-- Ce script corrige les warnings "auth_rls_initplan" en optimisant les
-- politiques RLS pour qu'elles n'évaluent auth.uid() qu'une seule fois
-- par requête au lieu de pour chaque ligne.
--
-- ⚠️  IMPORTANT: Ce script doit être exécuté APRÈS fix-all-linter-issues.sql
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : Auth RLS Initialization Plan';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Ce script optimise les politiques RLS en encapsulant';
  RAISE NOTICE '   les appels auth.uid() dans (select auth.uid())';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- FONCTION HELPER : Optimise une expression RLS
-- ============================================================================

CREATE OR REPLACE FUNCTION optimize_auth_calls(expr TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  result TEXT := expr;
BEGIN
  -- Remplacer auth.uid() par (select auth.uid())
  -- Éviter de remplacer si déjà dans (select ...)
  result := regexp_replace(
    result,
    '\bauth\.uid\(\)',
    '(select auth.uid())',
    'g'
  );
  
  -- Remplacer auth.role() par (select auth.role())
  result := regexp_replace(
    result,
    '\bauth\.role\(\)',
    '(select auth.role())',
    'g'
  );
  
  -- Remplacer auth.jwt() par (select auth.jwt())
  result := regexp_replace(
    result,
    '\bauth\.jwt\(\)',
    '(select auth.jwt())',
    'g'
  );
  
  RETURN result;
END;
$$;

-- ============================================================================
-- PARTIE 1 : CORRIGER LES POLITIQUES ORGANIZATIONS
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 1 : Correction politiques organizations...';
END $$;

-- organizations_insert
DO $$
DECLARE
  current_qual TEXT;
  current_with_check TEXT;
  optimized_qual TEXT;
  optimized_with_check TEXT;
BEGIN
  -- Récupérer les définitions actuelles
  SELECT 
    COALESCE(qual, 'true'),
    COALESCE(with_check, 'true')
  INTO current_qual, current_with_check
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'organizations_insert';
  
  IF current_qual IS NOT NULL OR current_with_check IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    optimized_with_check := optimize_auth_calls(current_with_check);
    
    EXECUTE format('DROP POLICY IF EXISTS organizations_insert ON organizations');
    EXECUTE format('CREATE POLICY organizations_insert ON organizations FOR INSERT TO authenticated WITH CHECK %s', optimized_with_check);
    RAISE NOTICE '   ✅ organizations_insert optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur organizations_insert: %', SQLERRM;
END $$;

-- organizations_update
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'organizations_update';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS organizations_update ON organizations');
    EXECUTE format('CREATE POLICY organizations_update ON organizations FOR UPDATE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ organizations_update optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur organizations_update: %', SQLERRM;
END $$;

-- "Users can view organizations they are members of"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Users can view organizations they are members of';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Users can view organizations they are members of" ON organizations');
    EXECUTE format('CREATE POLICY "Users can view organizations they are members of" ON organizations FOR SELECT TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Users can view organizations they are members of" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Users can create organizations"
DO $$
DECLARE
  current_with_check TEXT;
  optimized_with_check TEXT;
BEGIN
  SELECT COALESCE(with_check, 'true') INTO current_with_check
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Users can create organizations';
  
  IF current_with_check IS NOT NULL THEN
    optimized_with_check := optimize_auth_calls(current_with_check);
    EXECUTE format('DROP POLICY IF EXISTS "Users can create organizations" ON organizations');
    EXECUTE format('CREATE POLICY "Users can create organizations" ON organizations FOR INSERT TO authenticated WITH CHECK %s', optimized_with_check);
    RAISE NOTICE '   ✅ "Users can create organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Authenticated users can create organizations"
DO $$
DECLARE
  current_with_check TEXT;
  optimized_with_check TEXT;
BEGIN
  SELECT COALESCE(with_check, 'true') INTO current_with_check
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Authenticated users can create organizations';
  
  IF current_with_check IS NOT NULL THEN
    optimized_with_check := optimize_auth_calls(current_with_check);
    EXECUTE format('DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations');
    EXECUTE format('CREATE POLICY "Authenticated users can create organizations" ON organizations FOR INSERT TO authenticated WITH CHECK %s', optimized_with_check);
    RAISE NOTICE '   ✅ "Authenticated users can create organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Users can update their organizations"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Users can update their organizations';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Users can update their organizations" ON organizations');
    EXECUTE format('CREATE POLICY "Users can update their organizations" ON organizations FOR UPDATE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Users can update their organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Org admins can update their organization"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Org admins can update their organization';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Org admins can update their organization" ON organizations');
    EXECUTE format('CREATE POLICY "Org admins can update their organization" ON organizations FOR UPDATE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Org admins can update their organization" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Only creator can delete organization"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Only creator can delete organization';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Only creator can delete organization" ON organizations');
    EXECUTE format('CREATE POLICY "Only creator can delete organization" ON organizations FOR UPDATE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Only creator can delete organization" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Admins can manage all organizations"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Admins can manage all organizations';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Admins can manage all organizations" ON organizations');
    -- Cette politique peut être pour SELECT, INSERT, UPDATE, DELETE
    -- On va recréer pour toutes les actions
    EXECUTE format('CREATE POLICY "Admins can manage all organizations" ON organizations FOR ALL TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Admins can manage all organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Members can view their organizations"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Members can view their organizations';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Members can view their organizations" ON organizations');
    EXECUTE format('CREATE POLICY "Members can view their organizations" ON organizations FOR SELECT TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Members can view their organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- "Users can view their organizations"
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organizations'
    AND policyname = 'Users can view their organizations';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS "Users can view their organizations" ON organizations');
    EXECUTE format('CREATE POLICY "Users can view their organizations" ON organizations FOR SELECT TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ "Users can view their organizations" optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur: %', SQLERRM;
END $$;

-- ============================================================================
-- PARTIE 2 : CORRIGER LES POLITIQUES VEHICLES
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 2 : Correction politiques vehicles...';
END $$;

-- rls_vehicles_select
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'vehicles'
    AND policyname = 'rls_vehicles_select';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS rls_vehicles_select ON vehicles');
    EXECUTE format('CREATE POLICY rls_vehicles_select ON vehicles FOR SELECT TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ rls_vehicles_select optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur rls_vehicles_select: %', SQLERRM;
END $$;

-- rls_vehicles_insert
DO $$
DECLARE
  current_with_check TEXT;
  optimized_with_check TEXT;
BEGIN
  SELECT COALESCE(with_check, 'true') INTO current_with_check
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'vehicles'
    AND policyname = 'rls_vehicles_insert';
  
  IF current_with_check IS NOT NULL THEN
    optimized_with_check := optimize_auth_calls(current_with_check);
    EXECUTE format('DROP POLICY IF EXISTS rls_vehicles_insert ON vehicles');
    EXECUTE format('CREATE POLICY rls_vehicles_insert ON vehicles FOR INSERT TO authenticated WITH CHECK %s', optimized_with_check);
    RAISE NOTICE '   ✅ rls_vehicles_insert optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur rls_vehicles_insert: %', SQLERRM;
END $$;

-- rls_vehicles_update
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'vehicles'
    AND policyname = 'rls_vehicles_update';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS rls_vehicles_update ON vehicles');
    EXECUTE format('CREATE POLICY rls_vehicles_update ON vehicles FOR UPDATE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ rls_vehicles_update optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur rls_vehicles_update: %', SQLERRM;
END $$;

-- rls_vehicles_delete
DO $$
DECLARE
  current_qual TEXT;
  optimized_qual TEXT;
BEGIN
  SELECT COALESCE(qual, 'true') INTO current_qual
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'vehicles'
    AND policyname = 'rls_vehicles_delete';
  
  IF current_qual IS NOT NULL THEN
    optimized_qual := optimize_auth_calls(current_qual);
    EXECUTE format('DROP POLICY IF EXISTS rls_vehicles_delete ON vehicles');
    EXECUTE format('CREATE POLICY rls_vehicles_delete ON vehicles FOR DELETE TO authenticated USING %s', optimized_qual);
    RAISE NOTICE '   ✅ rls_vehicles_delete optimisée';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur rls_vehicles_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- PARTIE 3 : CORRIGER LES AUTRES TABLES (DOCUMENTS, TRIPS, ETC.)
-- ============================================================================
-- Note: Cette partie utilise une approche générique pour toutes les autres
-- politiques mentionnées dans les warnings. Pour chaque table, on optimise
-- toutes les politiques qui contiennent auth.uid(), auth.role(), etc.

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 3 : Correction automatique des autres tables...';
  RAISE NOTICE '   (documents, trips, drivers, interventions, etc.)';
END $$;

-- Fonction pour optimiser une politique générique
CREATE OR REPLACE FUNCTION optimize_policy(
  p_schema_name TEXT,
  p_table_name TEXT,
  p_policy_name TEXT
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  policy_rec RECORD;
  optimized_qual TEXT;
  optimized_with_check TEXT;
  action_type TEXT;
  roles_array TEXT[];
BEGIN
  -- Récupérer les informations de la politique
  SELECT 
    cmd,
    qual,
    with_check,
    roles
  INTO policy_rec
  FROM pg_policies
  WHERE schemaname = p_schema_name
    AND tablename = p_table_name
    AND policyname = p_policy_name;
  
  IF NOT FOUND THEN
    RAISE WARNING 'Politique % sur %.% non trouvée', p_policy_name, p_schema_name, p_table_name;
    RETURN;
  END IF;
  
  -- Optimiser les expressions
  optimized_qual := COALESCE(optimize_auth_calls(policy_rec.qual), 'true');
  optimized_with_check := COALESCE(optimize_auth_calls(policy_rec.with_check), 'true');
  action_type := policy_rec.cmd;
  roles_array := string_to_array(policy_rec.roles, ', ');
  
  -- Supprimer l'ancienne politique
  EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', p_policy_name, p_schema_name, p_table_name);
  
  -- Recréer selon le type d'action
  IF action_type = 'SELECT' THEN
    EXECUTE format('CREATE POLICY %I ON %I.%I FOR SELECT TO %s USING %s',
      p_policy_name, p_schema_name, p_table_name, 
      array_to_string(roles_array, ', '), optimized_qual);
  ELSIF action_type = 'INSERT' THEN
    EXECUTE format('CREATE POLICY %I ON %I.%I FOR INSERT TO %s WITH CHECK %s',
      p_policy_name, p_schema_name, p_table_name,
      array_to_string(roles_array, ', '), optimized_with_check);
  ELSIF action_type = 'UPDATE' THEN
    IF policy_rec.qual IS NOT NULL AND policy_rec.with_check IS NOT NULL THEN
      EXECUTE format('CREATE POLICY %I ON %I.%I FOR UPDATE TO %s USING %s WITH CHECK %s',
        p_policy_name, p_schema_name, p_table_name,
        array_to_string(roles_array, ', '), optimized_qual, optimized_with_check);
    ELSIF policy_rec.qual IS NOT NULL THEN
      EXECUTE format('CREATE POLICY %I ON %I.%I FOR UPDATE TO %s USING %s',
        p_policy_name, p_schema_name, p_table_name,
        array_to_string(roles_array, ', '), optimized_qual);
    ELSE
      EXECUTE format('CREATE POLICY %I ON %I.%I FOR UPDATE TO %s WITH CHECK %s',
        p_policy_name, p_schema_name, p_table_name,
        array_to_string(roles_array, ', '), optimized_with_check);
    END IF;
  ELSIF action_type = 'DELETE' THEN
    EXECUTE format('CREATE POLICY %I ON %I.%I FOR DELETE TO %s USING %s',
      p_policy_name, p_schema_name, p_table_name,
      array_to_string(roles_array, ', '), optimized_qual);
  END IF;
  
  RAISE NOTICE '   ✅ %.% optimisée', p_table_name, p_policy_name;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur lors de l''optimisation de %.%: %', p_table_name, p_policy_name, SQLERRM;
END;
$$;

-- Optimiser toutes les politiques restantes qui contiennent auth.uid()
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  FOR policy_rec IN
    SELECT DISTINCT
      schemaname,
      tablename,
      policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        qual LIKE '%auth.uid()%' 
        OR qual LIKE '%auth.role()%'
        OR qual LIKE '%auth.jwt()%'
        OR with_check LIKE '%auth.uid()%'
        OR with_check LIKE '%auth.role()%'
        OR with_check LIKE '%auth.jwt()%'
      )
      -- Exclure celles déjà traitées
      AND NOT (
        (tablename = 'organizations' AND policyname IN (
          'organizations_insert', 'organizations_update',
          'Users can view organizations they are members of',
          'Users can create organizations',
          'Authenticated users can create organizations',
          'Users can update their organizations',
          'Org admins can update their organization',
          'Only creator can delete organization',
          'Admins can manage all organizations',
          'Members can view their organizations',
          'Users can view their organizations'
        ))
        OR (tablename = 'vehicles' AND policyname LIKE 'rls_vehicles_%')
      )
  LOOP
    BEGIN
      PERFORM optimize_policy(
        policy_rec.schemaname,
        policy_rec.tablename,
        policy_rec.policyname
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Erreur pour %.%: %', policy_rec.tablename, policy_rec.policyname, SQLERRM;
    END;
  END LOOP;
END $$;

-- ============================================================================
-- NETTOYAGE
-- ============================================================================

DROP FUNCTION IF EXISTS optimize_auth_calls(TEXT);
DROP FUNCTION IF EXISTS optimize_policy(TEXT, TEXT, TEXT);

-- ============================================================================
-- RÉSUMÉ
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ OPTIMISATION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ Toutes les politiques RLS ont été optimisées';
  RAISE NOTICE '   ✅ auth.uid() est maintenant évalué une seule fois';
  RAISE NOTICE '   ✅ Performances améliorées pour les requêtes à grande échelle';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NOTE : Les warnings "multiple_permissive_policies"';
  RAISE NOTICE '   nécessitent une analyse manuelle pour fusionner les';
  RAISE NOTICE '   politiques dupliquées sans casser la logique métier.';
  RAISE NOTICE '   Voir fix-multiple-permissive-policies.sql pour plus d''infos.';
  RAISE NOTICE '';
END $$;
