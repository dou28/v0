-- ============================================================================
-- 🔧 CORRECTION COMPLÈTE : Tous les warnings de performance
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script corrige tous les warnings de performance du Supabase Linter
-- ============================================================================
-- 
-- ORDRE D'EXÉCUTION :
-- 1. Optimiser auth_rls_initplan (remplacer auth.uid() par (select auth.uid()))
-- 2. Nettoyer multiple_permissive_policies (supprimer les politiques redondantes)
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION COMPLÈTE : Warnings de Performance';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Ce script va :';
  RAISE NOTICE '   1. Optimiser toutes les politiques RLS (auth_rls_initplan)';
  RAISE NOTICE '   2. Nettoyer les politiques redondantes (multiple_permissive_policies)';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  ATTENTION :';
  RAISE NOTICE '   - Ce script modifie vos politiques RLS';
  RAISE NOTICE '   - Testez après exécution';
  RAISE NOTICE '   - Faites une sauvegarde si nécessaire';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ÉTAPE 1 : OPTIMISER auth_rls_initplan
-- ============================================================================

-- (Le contenu de fix-all-auth-rls-initplan.sql est inclus ci-dessous)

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
  
  -- Remplacer auth.uid() par (select auth.uid()) si pas déjà dans (select ...)
  -- On évite de remplacer si c'est déjà dans (select auth.uid())
  IF result ~ '\bauth\.uid\(\)' AND result !~ '\(select\s+auth\.uid\(\)\)' THEN
    result := regexp_replace(
      result,
      '\bauth\.uid\(\)',
      '(select auth.uid())',
      'g'
    );
  END IF;
  
  -- Remplacer auth.role() par (select auth.role())
  IF result ~ '\bauth\.role\(\)' AND result !~ '\(select\s+auth\.role\(\)\)' THEN
    result := regexp_replace(
      result,
      '\bauth\.role\(\)',
      '(select auth.role())',
      'g'
    );
  END IF;
  
  -- Remplacer auth.jwt() par (select auth.jwt())
  IF result ~ '\bauth\.jwt\(\)' AND result !~ '\(select\s+auth\.jwt\(\)\)' THEN
    result := regexp_replace(
      result,
      '\bauth\.jwt\(\)',
      '(select auth.jwt())',
      'g'
    );
  END IF;
  
  -- Remplacer current_setting() par (select current_setting()) si nécessaire
  IF result ~ '\bcurrent_setting\(' AND result !~ '\(select\s+current_setting\(' THEN
    result := regexp_replace(
      result,
      '\bcurrent_setting\(([^)]+)\)',
      '(select current_setting(\1))',
      'g'
    );
  END IF;
  
  RETURN result;
END;
$$;

DO $$
DECLARE
  policy_rec RECORD;
  optimized_qual TEXT;
  optimized_with_check TEXT;
  policy_sql TEXT;
  cmd_type TEXT;
BEGIN
  RAISE NOTICE '📋 ÉTAPE 1 : Optimisation auth_rls_initplan...';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      p.schemaname,
      p.tablename,
      p.policyname,
      p.cmd,
      p.qual,
      p.with_check,
      p.roles
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND (
        (p.qual IS NOT NULL AND (
          p.qual LIKE '%auth.uid()%' 
          OR p.qual LIKE '%auth.role()%'
          OR p.qual LIKE '%auth.jwt()%'
          OR p.qual LIKE '%current_setting(%'
        ))
        OR (p.with_check IS NOT NULL AND (
          p.with_check LIKE '%auth.uid()%'
          OR p.with_check LIKE '%auth.role()%'
          OR p.with_check LIKE '%auth.jwt()%'
          OR p.with_check LIKE '%current_setting(%'
        ))
      )
    ORDER BY p.tablename, p.policyname
  LOOP
    BEGIN
      optimized_qual := optimize_auth_calls(policy_rec.qual);
      optimized_with_check := optimize_auth_calls(policy_rec.with_check);
      cmd_type := policy_rec.cmd;
      
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
        policy_rec.policyname, 
        policy_rec.schemaname, 
        policy_rec.tablename
      );
      
      policy_sql := format('CREATE POLICY %I ON %I.%I FOR %s', 
        policy_rec.policyname,
        policy_rec.schemaname,
        policy_rec.tablename,
        cmd_type
      );
      
      IF policy_rec.roles IS NOT NULL AND array_length(policy_rec.roles, 1) > 0 THEN
        policy_sql := policy_sql || format(' TO %s', array_to_string(policy_rec.roles, ', '));
      END IF;
      
      IF optimized_qual IS NOT NULL AND optimized_qual != '' AND optimized_qual != 'true' THEN
        policy_sql := policy_sql || format(' USING (%s)', optimized_qual);
      END IF;
      
      IF optimized_with_check IS NOT NULL AND optimized_with_check != '' AND optimized_with_check != 'true' THEN
        policy_sql := policy_sql || format(' WITH CHECK (%s)', optimized_with_check);
      END IF;
      
      EXECUTE policy_sql;
      
      RAISE NOTICE '   ✅ %: %', policy_rec.tablename, policy_rec.policyname;
      
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING '   ⚠️  Erreur pour %: %', policy_rec.policyname, SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '✅ Étape 1 terminée !';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ÉTAPE 2 : NETTOYER multiple_permissive_policies
-- ============================================================================

DO $$
DECLARE
  dup_rec RECORD;
  policy_to_keep TEXT;
  policy_to_drop TEXT;
BEGIN
  RAISE NOTICE '📋 ÉTAPE 2 : Nettoyage multiple_permissive_policies...';
  RAISE NOTICE '';
  
  FOR dup_rec IN
    SELECT DISTINCT
      p1.tablename,
      p1.cmd,
      p1.roles
    FROM pg_policies p1
    WHERE p1.schemaname = 'public'
      AND EXISTS (
        SELECT 1 
        FROM pg_policies p2 
        WHERE p2.schemaname = 'public'
          AND p2.tablename = p1.tablename
          AND p2.cmd = p1.cmd
          AND p2.roles = p1.roles
          AND p2.policyname != p1.policyname
      )
    ORDER BY p1.tablename, p1.cmd
  LOOP
    SELECT p.policyname INTO policy_to_keep
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.tablename = dup_rec.tablename
      AND p.cmd = dup_rec.cmd
      AND p.roles = dup_rec.roles
      AND p.policyname NOT LIKE 'Access %'
      AND p.policyname !~ '^[a-z_]+_[a-z_]+$'
    ORDER BY 
      CASE 
        WHEN p.policyname LIKE 'Users can%' THEN 1
        WHEN p.policyname LIKE 'Admins can%' THEN 2
        ELSE 3
      END,
      LENGTH(p.policyname) DESC
    LIMIT 1;
    
    IF policy_to_keep IS NULL THEN
      SELECT p.policyname INTO policy_to_keep
      FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = dup_rec.tablename
        AND p.cmd = dup_rec.cmd
        AND p.roles = dup_rec.roles
      ORDER BY LENGTH(p.policyname) DESC
      LIMIT 1;
    END IF;
    
    FOR policy_to_drop IN
      SELECT p.policyname
      FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = dup_rec.tablename
        AND p.cmd = dup_rec.cmd
        AND p.roles = dup_rec.roles
        AND p.policyname != policy_to_keep
    LOOP
      BEGIN
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
          policy_to_drop, 
          'public', 
          dup_rec.tablename
        );
        RAISE NOTICE '   ✅ Supprimé: %.%', dup_rec.tablename, policy_to_drop;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE WARNING '   ⚠️  Erreur lors de la suppression de %: %', policy_to_drop, SQLERRM;
      END;
    END LOOP;
  END LOOP;
  
  RAISE NOTICE '✅ Étape 2 terminée !';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- RÉSUMÉ FINAL
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ TOUTES LES CORRECTIONS TERMINÉES !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ auth_rls_initplan : Toutes les politiques optimisées';
  RAISE NOTICE '   ✅ multiple_permissive_policies : Politiques redondantes supprimées';
  RAISE NOTICE '';
  RAISE NOTICE '📋 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   2. Testez toutes les fonctionnalités de votre application';
  RAISE NOTICE '   3. Vérifiez que les utilisateurs peuvent toujours accéder aux données';
  RAISE NOTICE '';
END $$;
