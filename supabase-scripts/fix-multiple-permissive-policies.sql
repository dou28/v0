-- ============================================================================
-- 🔧 CORRECTION : Multiple Permissive Policies
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script identifie et supprime les politiques RLS redondantes
-- ============================================================================
-- 
-- STRATÉGIE :
-- 1. Supprimer les politiques génériques "Access X" en faveur de politiques plus spécifiques
-- 2. Supprimer les politiques avec des noms génériques (table_name_action) en faveur de noms descriptifs
-- 3. Garder les politiques les plus spécifiques et descriptives
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : Multiple Permissive Policies';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  ATTENTION : Ce script supprime des politiques redondantes';
  RAISE NOTICE '   Analysez les résultats avant d''exécuter en production';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PARTIE 1 : IDENTIFIER LES POLITIQUES REDONDANTES
-- ============================================================================

DO $$
DECLARE
  dup_rec RECORD;
  policies_to_drop TEXT[] := ARRAY[]::TEXT[];
BEGIN
  RAISE NOTICE '📋 PARTIE 1 : Identification des politiques redondantes...';
  RAISE NOTICE '';
  
  -- Trouver les tables avec plusieurs politiques pour le même rôle et action
  FOR dup_rec IN
    SELECT 
      tablename,
      cmd,
      roles,
      array_agg(policyname ORDER BY 
        CASE 
          WHEN policyname LIKE 'Access %' THEN 1  -- Priorité basse pour "Access X"
          WHEN policyname ~ '^[a-z_]+_[a-z_]+$' THEN 2  -- Priorité basse pour "table_action"
          ELSE 3  -- Priorité haute pour noms descriptifs
        END
      ) as policy_names,
      COUNT(*) as policy_count
    FROM pg_policies
    WHERE schemaname = 'public'
    GROUP BY tablename, cmd, roles
    HAVING COUNT(*) > 1
    ORDER BY tablename, cmd
  LOOP
    RAISE NOTICE '   📊 Table: %, Action: %, Rôles: %', 
      dup_rec.tablename, 
      dup_rec.cmd, 
      array_to_string(dup_rec.roles, ', ');
    RAISE NOTICE '      Politiques trouvées: %', array_to_string(dup_rec.policy_names, ', ');
    
    -- Garder la dernière (la plus descriptive), supprimer les autres
    FOR i IN 1..array_length(dup_rec.policy_names, 1) - 1 LOOP
      policies_to_drop := policies_to_drop || format('%I.%I.%I', 
        'public', 
        dup_rec.tablename, 
        dup_rec.policy_names[i]
      );
      RAISE NOTICE '      ❌ À supprimer: %', dup_rec.policy_names[i];
    END LOOP;
    
    RAISE NOTICE '      ✅ À garder: %', dup_rec.policy_names[array_length(dup_rec.policy_names, 1)];
    RAISE NOTICE '';
  END LOOP;
  
  -- Stocker les politiques à supprimer dans une variable de session (pour la partie 2)
  -- Note: On ne peut pas passer de variables entre blocs DO, donc on les supprime directement
END $$;

-- ============================================================================
-- PARTIE 2 : SUPPRIMER LES POLITIQUES REDONDANTES
-- ============================================================================

DO $$
DECLARE
  dup_rec RECORD;
  policy_to_keep TEXT;
  policy_to_drop TEXT;
BEGIN
  RAISE NOTICE '📋 PARTIE 2 : Suppression des politiques redondantes...';
  RAISE NOTICE '';
  
  -- Supprimer les politiques génériques "Access X" quand il y a des politiques plus spécifiques
  FOR dup_rec IN
    SELECT DISTINCT
      tablename,
      cmd,
      roles
    FROM pg_policies
    WHERE schemaname = 'public'
      AND EXISTS (
        SELECT 1 
        FROM pg_policies p2 
        WHERE p2.schemaname = 'public'
          AND p2.tablename = pg_policies.tablename
          AND p2.cmd = pg_policies.cmd
          AND p2.roles = pg_policies.roles
          AND p2.policyname != pg_policies.policyname
      )
    ORDER BY tablename, cmd
  LOOP
    -- Trouver la politique à garder (la plus descriptive)
    SELECT policyname INTO policy_to_keep
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = dup_rec.tablename
      AND cmd = dup_rec.cmd
      AND roles = dup_rec.roles
      AND policyname NOT LIKE 'Access %'
      AND policyname !~ '^[a-z_]+_[a-z_]+$'
    ORDER BY 
      CASE 
        WHEN policyname LIKE 'Users can%' THEN 1
        WHEN policyname LIKE 'Admins can%' THEN 2
        ELSE 3
      END,
      LENGTH(policyname) DESC
    LIMIT 1;
    
    -- Si pas de politique descriptive trouvée, garder la plus longue
    IF policy_to_keep IS NULL THEN
      SELECT policyname INTO policy_to_keep
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = dup_rec.tablename
        AND cmd = dup_rec.cmd
        AND roles = dup_rec.roles
      ORDER BY LENGTH(policyname) DESC
      LIMIT 1;
    END IF;
    
    -- Supprimer toutes les autres politiques
    FOR policy_to_drop IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = dup_rec.tablename
        AND cmd = dup_rec.cmd
        AND roles = dup_rec.roles
        AND policyname != policy_to_keep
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
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Nettoyage terminé !';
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
  RAISE NOTICE '   ✅ Politiques redondantes identifiées';
  RAISE NOTICE '   ✅ Politiques génériques supprimées';
  RAISE NOTICE '   ✅ Politiques descriptives conservées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Vérifiez que les fonctionnalités fonctionnent toujours';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '';
END $$;
