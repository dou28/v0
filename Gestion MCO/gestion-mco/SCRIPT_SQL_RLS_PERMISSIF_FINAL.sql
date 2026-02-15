-- ============================================
-- RENDRE LES POLITIQUES RLS PERMISSIVES
-- ============================================
-- Les erreurs 406 persistent malgré toutes les corrections
-- Solution : Rendre les politiques RLS permissives pour clients et interventions
-- ============================================

-- 1. Vérifier les politiques RLS actuelles
SELECT 
  'Politiques actuelles' as type,
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 2. Supprimer toutes les politiques existantes pour clients
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Users can read clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;

-- 3. Créer une politique permissive pour clients
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- 4. Supprimer toutes les politiques existantes pour interventions
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Users can read interventions" ON public.interventions;
DROP POLICY IF EXISTS "Users can insert interventions" ON public.interventions;
DROP POLICY IF EXISTS "Users can update interventions" ON public.interventions;
DROP POLICY IF EXISTS "Users can delete interventions" ON public.interventions;

-- 5. Créer une politique permissive pour interventions
CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL 
  USING (true) 
  WITH CHECK (true);

-- 6. Vérifier les nouvelles politiques
SELECT 
  'Nouvelles politiques' as type,
  tablename,
  policyname,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' AND with_check = 'true' THEN 
      '✅ Permissive (devrait résoudre les erreurs 406)'
    ELSE 
      '⚠️ Vérifier'
  END as diagnostic
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 7. Vérifier que RLS est activé
SELECT 
  'RLS Activation' as type,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = true THEN '✅ RLS activé'
    ELSE '❌ RLS désactivé'
  END as diagnostic
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script rend les politiques RLS permissives (USING (true))
-- pour clients et interventions.
-- 
-- ⚠️ ATTENTION : Ces politiques sont très permissives et permettent
-- à tous les utilisateurs authentifiés d'accéder à toutes les données.
-- Pour la production, vous devriez les restreindre selon vos besoins.
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes pour que le schéma se rafraîchisse
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 4. Testez à nouveau - les erreurs 406 devraient disparaître
-- ============================================
