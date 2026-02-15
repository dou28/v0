-- ============================================================================
-- 🔧 CORRECTION SIMPLE : Multiple Permissive Policies
-- ============================================================================
-- Date: 21 janvier 2026
-- Script simple qui supprime les politiques redondantes
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION SIMPLE : Multiple Permissive Policies';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Supprimer les politiques génériques "Access X" et les politiques avec noms génériques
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
  RAISE NOTICE '✅ % politiques supprimées !', dropped_count;
END $$;

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ Politiques génériques "Access X" supprimées';
  RAISE NOTICE '   ✅ Politiques avec noms génériques supprimées';
  RAISE NOTICE '   ✅ Politiques descriptives conservées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Vérifiez que les fonctionnalités fonctionnent toujours';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '';
END $$;
