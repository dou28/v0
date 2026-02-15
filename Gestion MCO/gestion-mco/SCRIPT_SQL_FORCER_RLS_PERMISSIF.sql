-- ============================================
-- FORCER LES POLITIQUES RLS PERMISSIVES
-- ============================================
-- Script pour FORCER les politiques RLS permissives
-- et résoudre définitivement les erreurs 406
-- ============================================

-- 1. Voir l'état actuel AVANT modification
SELECT 
  'AVANT modification' as etat,
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 2. DÉSACTIVER temporairement RLS pour tester
-- (Option 1 : Désactiver RLS complètement)
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- 3. OU : Supprimer TOUTES les politiques et créer des politiques permissives
-- (Option 2 : Garder RLS activé mais avec politiques permissives)

-- Supprimer TOUTES les politiques existantes
DO $$
DECLARE
  r RECORD;
BEGIN
  -- Pour clients
  FOR r IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', r.policyname);
  END LOOP;
  
  -- Pour interventions
  FOR r IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'interventions'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.interventions', r.policyname);
  END LOOP;
END $$;

-- Réactiver RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- Créer des politiques permissives
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- 4. Voir l'état APRÈS modification
SELECT 
  'APRÈS modification' as etat,
  tablename,
  policyname,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' AND with_check = 'true' THEN 
      '✅ Permissive - Les erreurs 406 devraient disparaître'
    ELSE 
      '⚠️ Vérifier'
  END as diagnostic
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 5. Vérifier l'état de RLS
SELECT 
  'État RLS' as type,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = true THEN '✅ RLS activé avec politiques permissives'
    ELSE '⚠️ RLS désactivé'
  END as diagnostic
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- Attendre un peu pour que le schéma se rafraîchisse
SELECT pg_sleep(2);

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Désactive temporairement RLS
-- 2. Supprime TOUTES les politiques existantes
-- 3. Réactive RLS
-- 4. Crée des politiques permissives (USING (true))
-- 
-- ⚠️ ATTENTION : Ces politiques sont très permissives.
-- Pour la production, restreignez-les selon vos besoins.
-- 
-- Après l'exécution :
-- 1. Attendez 1-2 minutes pour que le schéma se rafraîchisse
-- 2. Videz COMPLÈTEMENT le cache du navigateur
-- 3. Fermez COMPLÈTEMENT le navigateur
-- 4. Rouvrez et testez
-- ============================================
