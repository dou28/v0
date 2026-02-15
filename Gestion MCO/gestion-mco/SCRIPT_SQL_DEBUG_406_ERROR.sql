-- ============================================
-- SCRIPT SQL POUR DÉBOGUER LES ERREURS 406
-- Les erreurs 406 peuvent être causées par :
-- 1. Colonnes demandées dans SELECT qui n'existent pas
-- 2. Problèmes avec les politiques RLS
-- 3. Problèmes avec les en-têtes HTTP
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier toutes les colonnes de interventions
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- ============================================
-- PARTIE 2: Vérifier toutes les colonnes de clients
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- ============================================
-- PARTIE 3: Vérifier les politiques RLS en détail
-- ============================================

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 4: Tester les politiques RLS manuellement
-- ============================================

-- Vérifier que auth.uid() fonctionne
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role;

-- Tester un SELECT simple sur clients (doit fonctionner si RLS est correct)
-- Décommentez pour tester :
/*
SELECT COUNT(*) FROM public.clients;
SELECT COUNT(*) FROM public.interventions;
*/

-- ============================================
-- PARTIE 5: Vérifier les contraintes NOT NULL
-- ============================================

-- Colonnes NOT NULL de interventions
SELECT 
  column_name,
  data_type,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
ORDER BY column_name;

-- ============================================
-- PARTIE 6: Solution alternative - Désactiver temporairement RLS pour tester
-- ============================================

-- ATTENTION : Ne faites cela QUE pour tester, puis réactivez RLS !
-- Décommentez seulement si vous voulez tester sans RLS :

/*
-- Désactiver RLS temporairement (POUR TEST UNIQUEMENT)
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- Tester les requêtes
-- Si ça fonctionne sans RLS, le problème vient des politiques RLS

-- RÉACTIVER RLS après le test
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
*/

-- ============================================
-- PARTIE 7: Recréer les politiques RLS de manière plus permissive
-- ============================================

-- Option : Créer des politiques plus permissives pour tester
-- Décommentez si les politiques actuelles ne fonctionnent pas :

/*
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- Créer des politiques très permissives (POUR TEST)
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (true)  -- Permet tout
  WITH CHECK (true);

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (true)  -- Permet tout
  WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
*/

-- ============================================
-- PARTIE 8: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script vous permet de diagnostiquer le problème exact
-- 
-- Causes possibles des erreurs 406 :
-- 1. Colonnes demandées dans SELECT qui n'existent pas
-- 2. Problèmes avec les politiques RLS (auth.uid() retourne NULL)
-- 3. Problèmes avec le format des données (Accept header)
-- 
-- Causes possibles des erreurs 400 :
-- 1. Colonnes NOT NULL non remplies
-- 2. Types de données incorrects
-- 3. Contraintes de clé étrangère violées
-- 
-- Utilisez les sections commentées pour tester progressivement
-- ============================================
