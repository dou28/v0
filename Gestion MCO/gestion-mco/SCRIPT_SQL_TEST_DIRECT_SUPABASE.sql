-- ============================================
-- TEST DIRECT DES REQUÊTES
-- ============================================
-- RLS est désactivé mais les erreurs 406 persistent
-- Testons directement les requêtes pour voir si le problème
-- vient de Supabase ou de l'application
-- ============================================

-- 1. Vérifier que les tables existent et sont accessibles
SELECT 
  'Existence tables' as test,
  tablename,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = t.tablename
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut
FROM (VALUES 
  ('clients'),
  ('interventions'),
  ('client_vehicles')
) AS t(tablename);

-- 2. Test SELECT * direct (comme dans le code)
SELECT 
  'Test SELECT * clients' as test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.clients
LIMIT 1;

SELECT 
  'Test SELECT * interventions' as test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.interventions
LIMIT 1;

SELECT 
  'Test SELECT * client_vehicles' as test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.client_vehicles
LIMIT 1;

-- 3. Vérifier TOUTES les colonnes de clients
SELECT 
  'Colonnes clients' as type,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- 4. Vérifier TOUTES les colonnes de interventions
SELECT 
  'Colonnes interventions' as type,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 5. Vérifier les permissions sur les tables
SELECT 
  'Permissions' as type,
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('clients', 'interventions', 'client_vehicles')
ORDER BY table_name, grantee;

-- 6. Vérifier s'il y a des vues qui pourraient interférer
SELECT 
  'Vues' as type,
  table_name,
  view_definition
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name IN ('clients', 'interventions', 'client_vehicles');

-- ============================================
-- SOLUTION : Vérifier la configuration Supabase
-- ============================================
-- Si les requêtes SQL fonctionnent mais pas via l'API REST,
-- le problème vient de la configuration Supabase :
-- 
-- 1. Vérifiez les clés API dans votre .env
-- 2. Vérifiez l'URL Supabase
-- 3. Vérifiez que les tables sont exposées via l'API REST
--    (dans Supabase Dashboard > API > Tables)
-- ============================================

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Si les requêtes SQL ci-dessus fonctionnent mais que
-- l'API REST retourne 406, le problème vient de :
-- 1. Configuration Supabase (tables non exposées)
-- 2. Clés API incorrectes
-- 3. Cache Supabase (attendre plus longtemps)
-- 4. Problème avec les en-têtes HTTP de l'application
-- ============================================
