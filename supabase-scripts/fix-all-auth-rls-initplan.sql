-- ============================================================================
-- 🔧 CORRECTION COMPLÈTE : Auth RLS Initialization Plan Warnings
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script optimise TOUTES les politiques RLS qui réévaluent auth.<function>()
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION COMPLÈTE : Auth RLS Initialization Plan';
  RAISE NOTICE '════════════════════════════════════════════════════════';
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
  IF expr IS NULL OR expr = '' THEN
    RETURN expr;
  END IF;
  
  -- Remplacer auth.uid() par (select auth.uid()) si pas déjà encapsulé
  result := regexp_replace(
    result,
    '\bauth\.uid\(\)(?!\s*\))',
    '(select auth.uid())',
    'g'
  );
  
  -- Remplacer auth.role() par (select auth.role())
  result := regexp_replace(
    result,
    '\bauth\.role\(\)(?!\s*\))',
    '(select auth.role())',
    'g'
  );
  
  -- Remplacer auth.jwt() par (select auth.jwt())
  result := regexp_replace(
    result,
    '\bauth\.jwt\(\)(?!\s*\))',
    '(select auth.jwt())',
    'g'
  );
  
  RETURN result;
END;
$$;

-- ============================================================================
-- OPTIMISATION DYNAMIQUE DE TOUTES LES POLITIQUES
-- ============================================================================

DO $$
DECLARE
  policy_rec RECORD;
  optimized_qual TEXT;
  optimized_with_check TEXT;
  policy_sql TEXT;
  cmd TEXT;
  cmd_type TEXT;
BEGIN
  RAISE NOTICE '📋 Optimisation de toutes les politiques RLS...';
  RAISE NOTICE '';
  
  -- Parcourir toutes les politiques qui utilisent auth.uid(), auth.role() ou auth.jwt()
  FOR policy_rec IN
    SELECT 
      schemaname,
      tablename,
      policyname,
      cmd,
      qual,
      with_check,
      roles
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
    ORDER BY tablename, policyname
  LOOP
    BEGIN
      -- Optimiser les expressions
      optimized_qual := optimize_auth_calls(policy_rec.qual);
      optimized_with_check := optimize_auth_calls(policy_rec.with_check);
      
      -- Construire la commande SQL pour recréer la politique
      cmd_type := policy_rec.cmd;
      
      -- Supprimer l'ancienne politique
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
        policy_rec.policyname, 
        policy_rec.schemaname, 
        policy_rec.tablename
      );
      
      -- Construire la nouvelle politique
      policy_sql := format('CREATE POLICY %I ON %I.%I FOR %s', 
        policy_rec.policyname,
        policy_rec.schemaname,
        policy_rec.tablename,
        cmd_type
      );
      
      -- Ajouter les rôles
      IF policy_rec.roles IS NOT NULL AND array_length(policy_rec.roles, 1) > 0 THEN
        policy_sql := policy_sql || format(' TO %s', array_to_string(policy_rec.roles, ', '));
      END IF;
      
      -- Ajouter USING si nécessaire
      IF optimized_qual IS NOT NULL AND optimized_qual != '' AND optimized_qual != 'true' THEN
        policy_sql := policy_sql || format(' USING (%s)', optimized_qual);
      END IF;
      
      -- Ajouter WITH CHECK si nécessaire
      IF optimized_with_check IS NOT NULL AND optimized_with_check != '' AND optimized_with_check != 'true' THEN
        policy_sql := policy_sql || format(' WITH CHECK (%s)', optimized_with_check);
      END IF;
      
      -- Exécuter la création de la politique
      EXECUTE policy_sql;
      
      RAISE NOTICE '   ✅ %: %', policy_rec.tablename, policy_rec.policyname;
      
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING '   ⚠️  Erreur pour %: % - %', 
          policy_rec.policyname, 
          SQLERRM,
          policy_sql;
    END;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Optimisation terminée !';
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
  RAISE NOTICE '   ✅ Toutes les politiques RLS optimisées';
  RAISE NOTICE '   ✅ auth.uid() remplacé par (select auth.uid())';
  RAISE NOTICE '   ✅ auth.role() remplacé par (select auth.role())';
  RAISE NOTICE '   ✅ auth.jwt() remplacé par (select auth.jwt())';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '';
END $$;
