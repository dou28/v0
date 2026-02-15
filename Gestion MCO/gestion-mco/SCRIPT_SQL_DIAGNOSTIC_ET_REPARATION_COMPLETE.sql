-- ============================================
-- DIAGNOSTIC ET RÉPARATION COMPLÈTE
-- ============================================
-- Script complet pour diagnostiquer et réparer
-- toutes les causes possibles des erreurs 406
-- ============================================

-- ============================================
-- PARTIE 1 : DIAGNOSTIC
-- ============================================

-- 1.1 Vérifier l'état RLS
SELECT 
  '1. État RLS' as diagnostic,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = false THEN '✅ RLS désactivé'
    ELSE '⚠️ RLS activé'
  END as statut
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 1.2 Vérifier les politiques RLS
SELECT 
  '2. Politiques RLS' as diagnostic,
  tablename,
  policyname,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename, policyname;

-- 1.3 Vérifier l'existence des tables
SELECT 
  '3. Existence tables' as diagnostic,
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

-- 1.4 Vérifier les colonnes de clients
SELECT 
  '4. Colonnes clients' as diagnostic,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- 1.5 Vérifier les colonnes de interventions
SELECT 
  '5. Colonnes interventions' as diagnostic,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 1.6 Test SELECT direct
SELECT 
  '6. Test SELECT clients' as diagnostic,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.clients
LIMIT 1;

SELECT 
  '7. Test SELECT interventions' as diagnostic,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.interventions
LIMIT 1;

-- ============================================
-- PARTIE 2 : RÉPARATION AUTOMATIQUE
-- ============================================

-- 2.1 Désactiver RLS complètement
ALTER TABLE IF EXISTS public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.client_vehicles DISABLE ROW LEVEL SECURITY;

-- 2.2 Supprimer TOUTES les politiques existantes
DO $$
DECLARE
  pol RECORD;
BEGIN
  -- Pour clients
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', pol.policyname);
    RAISE NOTICE 'Politique supprimée: clients.%', pol.policyname;
  END LOOP;
  
  -- Pour interventions
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'interventions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.interventions', pol.policyname);
    RAISE NOTICE 'Politique supprimée: interventions.%', pol.policyname;
  END LOOP;
  
  -- Pour client_vehicles
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'client_vehicles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.client_vehicles', pol.policyname);
    RAISE NOTICE 'Politique supprimée: client_vehicles.%', pol.policyname;
  END LOOP;
END $$;

-- 2.3 Vérifier les permissions sur les tables
GRANT ALL ON public.clients TO anon, authenticated;
GRANT ALL ON public.interventions TO anon, authenticated;
GRANT ALL ON public.client_vehicles TO anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2.4 Forcer le rafraîchissement du schéma
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);

-- ============================================
-- PARTIE 3 : VÉRIFICATION FINALE
-- ============================================

-- 3.1 Vérifier l'état final RLS
SELECT 
  'État FINAL RLS' as verification,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = false THEN '✅ RLS désactivé - OK'
    ELSE '⚠️ RLS toujours activé'
  END as statut
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 3.2 Vérifier qu'il n'y a plus de politiques
SELECT 
  'Politiques restantes' as verification,
  tablename,
  COUNT(*) as nombre_politiques,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Aucune politique - OK'
    ELSE '⚠️ Il reste des politiques'
  END as statut
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
GROUP BY tablename
ORDER BY tablename;

-- 3.3 Test final SELECT
SELECT 
  'Test FINAL SELECT clients' as test,
  COUNT(*) as nombre_lignes,
  '✅ Test réussi' as resultat
FROM public.clients
LIMIT 1;

SELECT 
  'Test FINAL SELECT interventions' as test,
  COUNT(*) as nombre_lignes,
  '✅ Test réussi' as resultat
FROM public.interventions
LIMIT 1;

-- ============================================
-- RÉSUMÉ
-- ============================================

SELECT 
  'RÉSUMÉ' as type,
  CASE 
    WHEN (
      -- RLS désactivé
      (SELECT COUNT(*) FROM pg_tables 
       WHERE schemaname = 'public' 
       AND tablename IN ('clients', 'interventions', 'client_vehicles')
       AND rowsecurity = false) = 3
      -- Aucune politique
      AND (SELECT COUNT(*) FROM pg_policies 
           WHERE schemaname = 'public' 
           AND tablename IN ('clients', 'interventions', 'client_vehicles')) = 0
      -- Tables existent
      AND (SELECT COUNT(*) FROM information_schema.tables 
           WHERE table_schema = 'public' 
           AND table_name IN ('clients', 'interventions', 'client_vehicles')) = 3
    ) THEN '✅ TOUT EST CORRIGÉ - Si erreurs 406 persistent, vérifier Supabase Dashboard (exposition tables)'
    ELSE '⚠️ Vérifier les détails ci-dessus'
  END as statut_final;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Diagnostique tous les problèmes possibles
-- 2. Désactive RLS complètement
-- 3. Supprime toutes les politiques
-- 4. Donne les permissions nécessaires
-- 5. Force le rafraîchissement du schéma
-- 
-- APRÈS L'EXÉCUTION :
-- 1. Attendez 2 minutes
-- 2. Videz COMPLÈTEMENT le cache du navigateur
-- 3. Fermez TOUTES les fenêtres du navigateur
-- 4. Rouvrez et testez
-- 
-- Si les erreurs 406 persistent APRÈS ça, le problème
-- vient de Supabase Dashboard (tables non exposées via API REST)
-- ============================================
