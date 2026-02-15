-- ============================================
-- DÉSACTIVER RLS COMPLÈTEMENT POUR TEST
-- ============================================
-- Si les erreurs 406 persistent malgré RLS permissif,
-- désactivons RLS complètement pour isoler le problème
-- ============================================

-- 1. Voir l'état actuel
SELECT 
  'État AVANT' as etat,
  tablename,
  rowsecurity as rls_active
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 2. DÉSACTIVER RLS complètement
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_vehicles DISABLE ROW LEVEL SECURITY;

-- 3. Supprimer toutes les politiques (au cas où)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', pol.policyname);
  END LOOP;
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'interventions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.interventions', pol.policyname);
  END LOOP;
  FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'client_vehicles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.client_vehicles', pol.policyname);
  END LOOP;
END $$;

-- 4. Voir l'état APRÈS
SELECT 
  'État APRÈS' as etat,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = false THEN '✅ RLS désactivé - Les erreurs 406 devraient disparaître'
    ELSE '⚠️ RLS toujours activé'
  END as diagnostic
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename;

-- 5. Vérifier qu'il n'y a plus de politiques
SELECT 
  'Politiques restantes' as type,
  tablename,
  policyname
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions', 'client_vehicles')
ORDER BY tablename, policyname;

-- 6. Forcer le rafraîchissement
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script désactive COMPLÈTEMENT RLS pour :
-- - clients
-- - interventions  
-- - client_vehicles
-- 
-- ⚠️ ATTENTION : RLS est maintenant DÉSACTIVÉ.
-- Tous les utilisateurs peuvent accéder à toutes les données.
-- 
-- APRÈS L'EXÉCUTION :
-- 1. Attendez 1-2 minutes
-- 2. Videz COMPLÈTEMENT le cache du navigateur
-- 3. Fermez TOUTES les fenêtres du navigateur
-- 4. Rouvrez et testez
-- 
-- Si les erreurs 406 persistent APRÈS ça, le problème
-- n'est PAS lié à RLS mais à autre chose (cache Supabase,
-- configuration API, en-têtes HTTP, etc.)
-- ============================================
