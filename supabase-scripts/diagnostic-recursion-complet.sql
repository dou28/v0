-- =========================================
-- DIAGNOSTIC COMPLET - Récursion
-- Date : 11 Janvier 2026
-- =========================================

-- 🔍 Lister TOUTES les policies sur organization_members
SELECT 
  '🔍 TOUTES LES POLICIES organization_members' as diagnostic,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_clause,
  with_check
FROM pg_policies
WHERE tablename = 'organization_members'
ORDER BY cmd, policyname;

-- 🔍 Compter les policies SELECT
SELECT 
  '📊 Nombre de policies SELECT' as diagnostic,
  COUNT(*) as count
FROM pg_policies
WHERE tablename = 'organization_members'
AND cmd = 'SELECT';

-- 🔍 Vérifier si RLS est activé
SELECT 
  '🔒 État RLS' as diagnostic,
  relname as table_name,
  relrowsecurity as rls_enabled,
  relforcerowsecurity as force_rls
FROM pg_class
WHERE relname = 'organization_members';

-- 🔍 Tester une simple requête SELECT (ceci devrait déclencher l'erreur si récursion)
DO $$
BEGIN
  RAISE NOTICE '🧪 Test SELECT sur organization_members...';
  PERFORM * FROM organization_members LIMIT 1;
  RAISE NOTICE '✅ SELECT fonctionne sans récursion';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ Erreur: %', SQLERRM;
END $$;
