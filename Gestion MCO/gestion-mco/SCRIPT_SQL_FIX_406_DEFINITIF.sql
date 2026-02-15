-- ============================================
-- CORRECTION DÉFINITIVE DES ERREURS 406
-- ============================================
-- Ce script résout définitivement les erreurs 406
-- en désactivant RLS ou en créant des politiques permissives
-- ============================================

-- OPTION 1 : DÉSACTIVER RLS (Solution la plus simple)
-- Décommentez ces lignes si vous voulez désactiver RLS complètement
/*
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;
*/

-- OPTION 2 : GARDER RLS MAIS AVEC POLITIQUES PERMISSIVES (Recommandé)
-- Supprimer TOUTES les politiques existantes
DO $$
DECLARE
  pol RECORD;
BEGIN
  -- Supprimer toutes les politiques pour clients
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', pol.policyname);
    RAISE NOTICE 'Politique supprimée: %', pol.policyname;
  END LOOP;
  
  -- Supprimer toutes les politiques pour interventions
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'interventions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.interventions', pol.policyname);
    RAISE NOTICE 'Politique supprimée: %', pol.policyname;
  END LOOP;
END $$;

-- S'assurer que RLS est activé
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- Créer des politiques TRÈS permissives
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- Vérifier que tout est correct
SELECT 
  tablename,
  policyname,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' AND with_check = 'true' THEN '✅ OK'
    ELSE '❌ PROBLÈME'
  END as statut
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');

-- FORCER le rafraîchissement du schéma Supabase
NOTIFY pgrst, 'reload schema';

-- Attendre 2 secondes
SELECT pg_sleep(2);

-- Vérifier l'état final
SELECT 
  'État final' as verification,
  tablename,
  rowsecurity as rls_active,
  (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = t.tablename) as nombre_politiques
FROM pg_tables t
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Supprime TOUTES les politiques RLS existantes
-- 2. Crée des politiques permissives (USING (true))
-- 3. Force le rafraîchissement du schéma
-- 
-- APRÈS L'EXÉCUTION :
-- 1. Attendez 1 MINUTE
-- 2. Videz le cache : Ctrl+Shift+Delete (cochez TOUT)
-- 3. Fermez TOUTES les fenêtres du navigateur
-- 4. Rouvrez le navigateur
-- 5. Rechargez : Ctrl+Shift+R
-- 
-- Les erreurs 406 DOIVENT disparaître après ça.
-- ============================================
