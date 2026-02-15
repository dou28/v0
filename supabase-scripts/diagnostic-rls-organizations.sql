-- ============================================================================
-- 🔍 DIAGNOSTIC : État actuel des politiques RLS pour organizations
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script affiche l'état actuel des politiques RLS
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 DIAGNOSTIC : Politiques RLS Organizations';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 1. VÉRIFIER L'ÉTAT RLS DES TABLES
-- ============================================================================

DO $$
DECLARE
  rls_enabled BOOLEAN;
BEGIN
  RAISE NOTICE '📋 État RLS des tables :';
  RAISE NOTICE '';
  
  -- Vérifier organization_members
  SELECT rowsecurity INTO rls_enabled
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'organization_members';
  
  IF rls_enabled THEN
    RAISE NOTICE '   ✅ organization_members : RLS activé';
  ELSE
    RAISE NOTICE '   ❌ organization_members : RLS DÉSACTIVÉ';
  END IF;
  
  -- Vérifier organizations
  SELECT rowsecurity INTO rls_enabled
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'organizations';
  
  IF rls_enabled THEN
    RAISE NOTICE '   ✅ organizations : RLS activé';
  ELSE
    RAISE NOTICE '   ❌ organizations : RLS DÉSACTIVÉ';
  END IF;
  
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 2. LISTER TOUTES LES POLITIQUES POUR organization_members
-- ============================================================================

DO $$
DECLARE
  policy_rec RECORD;
  policy_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Politiques pour organization_members :';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      policyname,
      cmd,
      qual,
      with_check,
      roles
    FROM pg_policies
    WHERE schemaname = 'public' 
      AND tablename = 'organization_members'
    ORDER BY cmd, policyname
  LOOP
    policy_count := policy_count + 1;
    RAISE NOTICE '   [%] %', policy_count, policy_rec.policyname;
    RAISE NOTICE '       Action: %', policy_rec.cmd;
    RAISE NOTICE '       Rôles: %', array_to_string(policy_rec.roles, ', ');
    IF policy_rec.qual IS NOT NULL THEN
      RAISE NOTICE '       USING: %', policy_rec.qual;
      IF policy_rec.qual LIKE '%auth.uid()%' AND policy_rec.qual !~ '\(select\s+auth\.uid\(\)\)' THEN
        RAISE NOTICE '       ⚠️  ATTENTION: Utilise auth.uid() sans (select ...)';
      END IF;
    END IF;
    IF policy_rec.with_check IS NOT NULL THEN
      RAISE NOTICE '       WITH CHECK: %', policy_rec.with_check;
      IF policy_rec.with_check LIKE '%auth.uid()%' AND policy_rec.with_check !~ '\(select\s+auth\.uid\(\)\)' THEN
        RAISE NOTICE '       ⚠️  ATTENTION: Utilise auth.uid() sans (select ...)';
      END IF;
    END IF;
    RAISE NOTICE '';
  END LOOP;
  
  IF policy_count = 0 THEN
    RAISE NOTICE '   ⚠️  AUCUNE POLITIQUE TROUVÉE';
  ELSE
    RAISE NOTICE '   Total: % politique(s)', policy_count;
  END IF;
  
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 3. LISTER TOUTES LES POLITIQUES POUR organizations
-- ============================================================================

DO $$
DECLARE
  policy_rec RECORD;
  policy_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Politiques pour organizations :';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      policyname,
      cmd,
      qual,
      with_check,
      roles
    FROM pg_policies
    WHERE schemaname = 'public' 
      AND tablename = 'organizations'
    ORDER BY cmd, policyname
  LOOP
    policy_count := policy_count + 1;
    RAISE NOTICE '   [%] %', policy_count, policy_rec.policyname;
    RAISE NOTICE '       Action: %', policy_rec.cmd;
    RAISE NOTICE '       Rôles: %', array_to_string(policy_rec.roles, ', ');
    IF policy_rec.qual IS NOT NULL THEN
      RAISE NOTICE '       USING: %', policy_rec.qual;
      IF policy_rec.qual LIKE '%auth.uid()%' AND policy_rec.qual !~ '\(select\s+auth\.uid\(\)\)' THEN
        RAISE NOTICE '       ⚠️  ATTENTION: Utilise auth.uid() sans (select ...)';
      END IF;
    END IF;
    IF policy_rec.with_check IS NOT NULL THEN
      RAISE NOTICE '       WITH CHECK: %', policy_rec.with_check;
      IF policy_rec.with_check LIKE '%auth.uid()%' AND policy_rec.with_check !~ '\(select\s+auth\.uid\(\)\)' THEN
        RAISE NOTICE '       ⚠️  ATTENTION: Utilise auth.uid() sans (select ...)';
      END IF;
    END IF;
    RAISE NOTICE '';
  END LOOP;
  
  IF policy_count = 0 THEN
    RAISE NOTICE '   ⚠️  AUCUNE POLITIQUE TROUVÉE';
  ELSE
    RAISE NOTICE '   Total: % politique(s)', policy_count;
  END IF;
  
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 4. VÉRIFIER LES POLITIQUES MULTIPLES
-- ============================================================================

DO $$
DECLARE
  dup_rec RECORD;
  dup_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Vérification des politiques multiples (même rôle + action) :';
  RAISE NOTICE '';
  
  FOR dup_rec IN
    SELECT 
      tablename,
      cmd,
      roles,
      COUNT(*) as policy_count,
      array_agg(policyname) as policy_names
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('organizations', 'organization_members')
    GROUP BY tablename, cmd, roles
    HAVING COUNT(*) > 1
    ORDER BY tablename, cmd
  LOOP
    dup_count := dup_count + 1;
    RAISE NOTICE '   ⚠️  %: % politiques pour % / %', 
      dup_rec.tablename, 
      dup_rec.policy_count,
      dup_rec.cmd,
      array_to_string(dup_rec.roles, ', ');
    RAISE NOTICE '       Politiques: %', array_to_string(dup_rec.policy_names, ', ');
    RAISE NOTICE '';
  END LOOP;
  
  IF dup_count = 0 THEN
    RAISE NOTICE '   ✅ Aucune politique multiple trouvée';
  ELSE
    RAISE NOTICE '   ⚠️  Total: % groupe(s) avec politiques multiples', dup_count;
  END IF;
  
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- RÉSUMÉ FINAL
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ DIAGNOSTIC TERMINÉ !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📋 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Vérifiez les avertissements ci-dessus';
  RAISE NOTICE '   2. Si des politiques utilisent auth.uid() sans (select ...),';
  RAISE NOTICE '      exécutez: fix-rls-organizations-urgent.sql';
  RAISE NOTICE '   3. Si des politiques multiples existent,';
  RAISE NOTICE '      exécutez: fix-multiple-permissive-policies-simple.sql';
  RAISE NOTICE '';
END $$;
