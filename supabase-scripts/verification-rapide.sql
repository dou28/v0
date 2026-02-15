-- ============================================================================
-- 🔍 VÉRIFICATION RAPIDE : État des politiques RLS
-- ============================================================================
-- Date: 21 janvier 2026
-- Script rapide pour vérifier combien de politiques doivent être corrigées
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION RAPIDE : Politiques RLS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Compter les politiques qui utilisent auth.uid() sans (select ...)
DO $$
DECLARE
  count_auth_uid INT := 0;
  count_auth_role INT := 0;
  count_auth_jwt INT := 0;
  count_total INT := 0;
BEGIN
  -- Compter auth.uid()
  SELECT COUNT(*) INTO count_auth_uid
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND (
      (p.qual IS NOT NULL AND p.qual LIKE '%auth.uid()%' AND p.qual !~ '\(select\s+auth\.uid\(\)\)')
      OR (p.with_check IS NOT NULL AND p.with_check LIKE '%auth.uid()%' AND p.with_check !~ '\(select\s+auth\.uid\(\)\)')
    );
  
  -- Compter auth.role()
  SELECT COUNT(*) INTO count_auth_role
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND (
      (p.qual IS NOT NULL AND p.qual LIKE '%auth.role()%' AND p.qual !~ '\(select\s+auth\.role\(\)\)')
      OR (p.with_check IS NOT NULL AND p.with_check LIKE '%auth.role()%' AND p.with_check !~ '\(select\s+auth\.role\(\)\)')
    );
  
  -- Compter auth.jwt()
  SELECT COUNT(*) INTO count_auth_jwt
  FROM pg_policies p
  WHERE p.schemaname = 'public'
    AND (
      (p.qual IS NOT NULL AND p.qual LIKE '%auth.jwt()%' AND p.qual !~ '\(select\s+auth\.jwt\(\)\)')
      OR (p.with_check IS NOT NULL AND p.with_check LIKE '%auth.jwt()%' AND p.with_check !~ '\(select\s+auth\.jwt\(\)\)')
    );
  
  count_total := count_auth_uid + count_auth_role + count_auth_jwt;
  
  RAISE NOTICE '📊 POLITIQUES À OPTIMISER (auth_rls_initplan) :';
  RAISE NOTICE '';
  RAISE NOTICE '   auth.uid() non optimisé : %', count_auth_uid;
  RAISE NOTICE '   auth.role() non optimisé : %', count_auth_role;
  RAISE NOTICE '   auth.jwt() non optimisé  : %', count_auth_jwt;
  RAISE NOTICE '   ─────────────────────────────';
  RAISE NOTICE '   TOTAL                    : %', count_total;
  RAISE NOTICE '';
  
  IF count_total = 0 THEN
    RAISE NOTICE '   ✅ Toutes les politiques sont optimisées !';
  ELSE
    RAISE NOTICE '   ⚠️  % politique(s) doivent être optimisées', count_total;
    RAISE NOTICE '   💡 Exécutez : fix-all-performance-warnings-complete.sql';
  END IF;
  
  RAISE NOTICE '';
END $$;

-- Compter les politiques multiples
DO $$
DECLARE
  count_duplicates INT := 0;
BEGIN
  SELECT COUNT(*) INTO count_duplicates
  FROM (
    SELECT tablename, cmd, roles, COUNT(*) as policy_count
    FROM pg_policies
    WHERE schemaname = 'public'
    GROUP BY tablename, cmd, roles
    HAVING COUNT(*) > 1
  ) duplicates;
  
  RAISE NOTICE '📊 POLITIQUES MULTIPLES (multiple_permissive_policies) :';
  RAISE NOTICE '';
  RAISE NOTICE '   Groupes avec politiques multiples : %', count_duplicates;
  RAISE NOTICE '';
  
  IF count_duplicates = 0 THEN
    RAISE NOTICE '   ✅ Aucune politique multiple trouvée !';
  ELSE
    RAISE NOTICE '   ⚠️  % groupe(s) ont des politiques multiples', count_duplicates;
    RAISE NOTICE '   💡 Exécutez : fix-all-performance-warnings-complete.sql';
  END IF;
  
  RAISE NOTICE '';
END $$;

-- Afficher un résumé par table
DO $$
DECLARE
  table_rec RECORD;
  table_count INT := 0;
BEGIN
  RAISE NOTICE '📋 RÉSUMÉ PAR TABLE :';
  RAISE NOTICE '';
  
  FOR table_rec IN
    SELECT 
      tablename,
      COUNT(*) as policy_count,
      COUNT(CASE 
        WHEN (qual LIKE '%auth.uid()%' AND qual !~ '\(select\s+auth\.uid\(\)\)')
          OR (qual LIKE '%auth.role()%' AND qual !~ '\(select\s+auth\.role\(\)\)')
          OR (qual LIKE '%auth.jwt()%' AND qual !~ '\(select\s+auth\.jwt\(\)\)')
          OR (with_check LIKE '%auth.uid()%' AND with_check !~ '\(select\s+auth\.uid\(\)\)')
          OR (with_check LIKE '%auth.role()%' AND with_check !~ '\(select\s+auth\.role\(\)\)')
          OR (with_check LIKE '%auth.jwt()%' AND with_check !~ '\(select\s+auth\.jwt\(\)\)')
        THEN 1 
      END) as non_optimized_count
    FROM pg_policies
    WHERE schemaname = 'public'
    GROUP BY tablename
    HAVING COUNT(CASE 
      WHEN (qual LIKE '%auth.uid()%' AND qual !~ '\(select\s+auth\.uid\(\)\)')
        OR (qual LIKE '%auth.role()%' AND qual !~ '\(select\s+auth\.role\(\)\)')
        OR (qual LIKE '%auth.jwt()%' AND qual !~ '\(select\s+auth\.jwt\(\)\)')
        OR (with_check LIKE '%auth.uid()%' AND with_check !~ '\(select\s+auth\.uid\(\)\)')
        OR (with_check LIKE '%auth.role()%' AND with_check !~ '\(select\s+auth\.role\(\)\)')
        OR (with_check LIKE '%auth.jwt()%' AND with_check !~ '\(select\s+auth\.jwt\(\)\)')
      THEN 1 
    END) > 0
    ORDER BY non_optimized_count DESC, tablename
    LIMIT 20
  LOOP
    table_count := table_count + 1;
    RAISE NOTICE '   [%] % : % politique(s), % non optimisée(s)', 
      table_count, 
      table_rec.tablename, 
      table_rec.policy_count,
      table_rec.non_optimized_count;
  END LOOP;
  
  IF table_count = 0 THEN
    RAISE NOTICE '   ✅ Toutes les tables sont optimisées !';
  END IF;
  
  RAISE NOTICE '';
END $$;

DO $$ BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ VÉRIFICATION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📋 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Si des politiques doivent être optimisées :';
  RAISE NOTICE '      → Exécutez : fix-all-performance-warnings-complete.sql';
  RAISE NOTICE '   2. Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   3. Testez votre application';
  RAISE NOTICE '';
END $$;
