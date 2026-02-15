-- ============================================
-- SCRIPT SQL DE DIAGNOSTIC COMPLET
-- Pour identifier le problème exact
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier l'état actuel
-- ============================================

-- 1.1 Vérifier les colonnes de interventions
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 1.2 Vérifier les colonnes de clients
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- 1.3 Vérifier les politiques RLS
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 1.4 Vérifier que RLS est activé
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');

-- ============================================
-- PARTIE 2: Test de connexion et session
-- ============================================

-- 2.1 Vérifier que auth.uid() fonctionne (à exécuter en tant qu'utilisateur authentifié)
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  auth.jwt() as current_jwt;

-- ============================================
-- PARTIE 3: Vérifier les contraintes
-- ============================================

-- 3.1 Vérifier les contraintes NOT NULL sur interventions
SELECT 
  table_name,
  column_name,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
ORDER BY column_name;

-- 3.2 Vérifier les clés étrangères
SELECT
  tc.table_name, 
  kcu.column_name, 
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('clients', 'interventions');

-- ============================================
-- PARTIE 4: Forcer le rafraîchissement complet
-- ============================================

-- 4.1 Rafraîchir le schéma Supabase
NOTIFY pgrst, 'reload schema';

-- 4.2 Invalider le cache PostgreSQL (si disponible)
-- SELECT pg_notify('pgrst', 'reload schema');

-- ============================================
-- PARTIE 5: Suggestions de correction
-- ============================================

-- Si les erreurs 406 persistent, essayez de recréer les politiques :
/*
-- Supprimer et recréer les politiques
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

NOTIFY pgrst, 'reload schema';
*/

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script vous permet de diagnostiquer le problème exact
-- Exécutez-le et vérifiez les résultats pour identifier la cause
-- ============================================
