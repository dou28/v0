-- ============================================
-- VÉRIFIER LES COLONNES EXACTES
-- ============================================
-- Les erreurs 406 persistent malgré RLS permissif
-- Vérifions si toutes les colonnes demandées existent VRAIMENT
-- ============================================

-- 1. TOUTES les colonnes de la table clients
SELECT 
  'clients' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- 2. TOUTES les colonnes de la table interventions
SELECT 
  'interventions' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 3. Test de SELECT avec SELECT * (comme dans ClientContext.tsx)
-- Si cette requête fonctionne, le problème vient du SELECT spécifique
SELECT 
  'Test SELECT * clients' as test,
  COUNT(*) as nombre_lignes
FROM public.clients
LIMIT 1;

SELECT 
  'Test SELECT * interventions' as test,
  COUNT(*) as nombre_lignes
FROM public.interventions
LIMIT 1;

-- 4. Vérifier s'il y a des vues ou des colonnes calculées
SELECT 
  'Vues' as type,
  table_name,
  view_definition
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name IN ('clients', 'interventions');

-- 5. Vérifier les permissions sur les tables
SELECT 
  'Permissions' as type,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('clients', 'interventions')
ORDER BY table_name, grantee;

-- ============================================
-- SOLUTION ALTERNATIVE : Désactiver RLS complètement
-- ============================================
-- Si les erreurs 406 persistent, essayez de désactiver RLS complètement :

/*
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- Vérifier
SELECT 
  tablename,
  rowsecurity as rls_active
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');
*/

-- ============================================
-- FIN DU SCRIPT
-- ============================================
