-- ============================================
-- VÉRIFIER L'EXPOSITION API DES TABLES
-- ============================================
-- Vérifie si les tables sont bien exposées via l'API REST
-- ============================================

-- 1. Vérifier que les tables existent dans le schéma public
SELECT 
  'Existence tables' as verification,
  tablename,
  schemaname,
  CASE 
    WHEN schemaname = 'public' THEN '✅ Dans schéma public'
    ELSE '⚠️ Dans autre schéma'
  END as statut
FROM pg_tables
WHERE tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 2. Vérifier les permissions sur les tables
SELECT 
  'Permissions' as verification,
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('clients', 'interventions', 'client_vehicles')
  AND grantee IN ('anon', 'authenticated', 'public')
ORDER BY table_name, grantee, privilege_type;

-- 3. Vérifier que RLS est désactivé
SELECT 
  'RLS Status' as verification,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = false THEN '✅ RLS désactivé'
    ELSE '❌ RLS activé'
  END as statut
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 4. Vérifier qu'il n'y a pas de politiques RLS
SELECT 
  'Politiques RLS' as verification,
  tablename,
  COUNT(*) as nombre_politiques,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Aucune politique'
    ELSE '⚠️ Il reste des politiques'
  END as statut
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
GROUP BY tablename
ORDER BY tablename;

-- 5. Donner explicitement les permissions à anon et authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.clients TO anon, authenticated;
GRANT ALL ON public.interventions TO anon, authenticated;
GRANT ALL ON public.client_vehicles TO anon, authenticated;

-- 6. Vérifier les colonnes pour s'assurer qu'elles sont accessibles
SELECT 
  'Colonnes clients' as verification,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

SELECT 
  'Colonnes interventions' as verification,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 7. Forcer le rafraîchissement
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);

-- ============================================
-- RÉSUMÉ
-- ============================================
SELECT 
  'RÉSUMÉ FINAL' as type,
  CASE 
    WHEN (
      -- Tables dans schéma public
      (SELECT COUNT(*) FROM pg_tables 
       WHERE schemaname = 'public' 
       AND tablename IN ('clients', 'interventions', 'client_vehicles')) = 3
      -- RLS désactivé
      AND (SELECT COUNT(*) FROM pg_tables 
           WHERE schemaname = 'public' 
           AND tablename IN ('clients', 'interventions', 'client_vehicles')
           AND rowsecurity = false) = 3
      -- Aucune politique
      AND (SELECT COUNT(*) FROM pg_policies 
           WHERE schemaname = 'public' 
           AND tablename IN ('clients', 'interventions', 'client_vehicles')) = 0
    ) THEN '✅ TOUT EST CORRIGÉ - Si erreurs 406 persistent, problème côté application (en-têtes HTTP)'
    ELSE '⚠️ Vérifier les détails ci-dessus'
  END as statut_final;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
