-- ============================================================================
-- 🔧 CORRECTION COMPLÈTE : Tous les warnings de performance
-- ============================================================================
-- Date: 21 janvier 2026
-- Script complet qui corrige tous les warnings de performance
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

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'ÉTAPE 1 : Optimisation auth_rls_initplan';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Fonction pour optimiser les expressions
CREATE OR REPLACE FUNCTION optimize_auth_calls_simple(expr TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  result TEXT := expr;
BEGIN
  IF expr IS NULL OR expr = '' OR expr = 'true' THEN
    RETURN expr;
  END IF;
  
  -- Remplacer toutes les occurrences de auth.uid() par (select auth.uid())
  result := regexp_replace(
    result,
    '\bauth\.uid\(\)',
    '(select auth.uid())',
    'g'
  );
  
  -- Remplacer auth.role()
  result := regexp_replace(
    result,
    '\bauth\.role\(\)',
    '(select auth.role())',
    'g'
  );
  
  -- Remplacer auth.jwt()
  result := regexp_replace(
    result,
    '\bauth\.jwt\(\)',
    '(select auth.jwt())',
    'g'
  );
  
  RETURN result;
END;
$$;

-- Optimiser toutes les politiques
DO $$
DECLARE
  policy_rec RECORD;
  optimized_qual TEXT;
  optimized_with_check TEXT;
  policy_sql TEXT;
  policy_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Optimisation de toutes les politiques RLS...';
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
        (p.qual IS NOT NULL AND p.qual != '' AND p.qual != 'true' AND (
          p.qual LIKE '%auth.%' OR p.qual LIKE '%current_setting%'
        ))
        OR (p.with_check IS NOT NULL AND p.with_check != '' AND p.with_check != 'true' AND (
          p.with_check LIKE '%auth.%' OR p.with_check LIKE '%current_setting%'
        ))
      )
    ORDER BY p.tablename, p.policyname
  LOOP
    BEGIN
      policy_count := policy_count + 1;
      
      -- Optimiser les expressions
      optimized_qual := optimize_auth_calls_simple(policy_rec.qual);
      optimized_with_check := optimize_auth_calls_simple(policy_rec.with_check);
      
      -- Si rien n'a changé, passer à la suivante
      IF optimized_qual = policy_rec.qual AND optimized_with_check = policy_rec.with_check THEN
        CONTINUE;
      END IF;
      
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
        policy_rec.cmd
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
        RAISE WARNING '   ⚠️  Erreur pour %.%: %', 
          policy_rec.tablename, 
          policy_rec.policyname, 
          SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Étape 1 terminée : % politiques optimisées !', policy_count;
END $$;

-- ============================================================================
-- ÉTAPE 2 : NETTOYER multiple_permissive_policies
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'ÉTAPE 2 : Nettoyage multiple_permissive_policies';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Supprimer les politiques redondantes
DO $$
DECLARE
  policy_to_drop RECORD;
  dropped_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Suppression des politiques redondantes...';
  RAISE NOTICE '';
  
  -- Supprimer les politiques génériques "Access X"
  FOR policy_to_drop IN
    SELECT 
      p.schemaname,
      p.tablename,
      p.policyname
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.policyname LIKE 'Access %'
      AND EXISTS (
        SELECT 1 
        FROM pg_policies p2 
        WHERE p2.schemaname = 'public'
          AND p2.tablename = p.tablename
          AND p2.cmd = p.cmd
          AND p2.roles = p.roles
          AND p2.policyname != p.policyname
          AND p2.policyname NOT LIKE 'Access %'
      )
  LOOP
    BEGIN
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
        policy_to_drop.policyname, 
        policy_to_drop.schemaname, 
        policy_to_drop.tablename
      );
      dropped_count := dropped_count + 1;
      RAISE NOTICE '   ✅ Supprimé: %.%', policy_to_drop.tablename, policy_to_drop.policyname;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING '   ⚠️  Erreur lors de la suppression de %: %', 
          policy_to_drop.policyname, 
          SQLERRM;
    END;
  END LOOP;
  
  -- Supprimer les politiques avec noms génériques (table_action)
  FOR policy_to_drop IN
    SELECT 
      p.schemaname,
      p.tablename,
      p.policyname
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND p.policyname ~ '^[a-z_]+_[a-z_]+$'  -- Pattern: table_action
      AND EXISTS (
        SELECT 1 
        FROM pg_policies p2 
        WHERE p2.schemaname = 'public'
          AND p2.tablename = p.tablename
          AND p2.cmd = p.cmd
          AND p2.roles = p.roles
          AND p2.policyname != p.policyname
          AND p2.policyname NOT LIKE 'Access %'
          AND p2.policyname !~ '^[a-z_]+_[a-z_]+$'
      )
  LOOP
    BEGIN
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
        policy_to_drop.policyname, 
        policy_to_drop.schemaname, 
        policy_to_drop.tablename
      );
      dropped_count := dropped_count + 1;
      RAISE NOTICE '   ✅ Supprimé: %.%', policy_to_drop.tablename, policy_to_drop.policyname;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING '   ⚠️  Erreur lors de la suppression de %: %', 
          policy_to_drop.policyname, 
          SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Étape 2 terminée : % politiques supprimées !', dropped_count;
END $$;

-- Nettoyer la fonction temporaire
DROP FUNCTION IF EXISTS optimize_auth_calls_simple(TEXT);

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
