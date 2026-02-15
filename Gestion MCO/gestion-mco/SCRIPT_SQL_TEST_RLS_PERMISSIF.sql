-- ============================================
-- SCRIPT SQL POUR TESTER AVEC RLS PERMISSIF
-- Permet de déterminer si le problème vient vraiment de RLS
-- Généré le 24/01/2026
-- ============================================
-- ⚠️ ATTENTION : Ce script permet TOUT temporairement
-- Utilisez-le SEULEMENT pour tester
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Créer des politiques très permissives (POUR TEST)
-- ============================================

-- Ces politiques permettent TOUT pour tester si le problème vient de RLS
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

-- ============================================
-- PARTIE 3: Vérification
-- ============================================

SELECT 
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 4: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- ⚠️ IMPORTANT : Ce script permet TOUT (USING (true))
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- 
-- RÉSULTATS POSSIBLES :
-- 
-- ✅ Si les erreurs 406/400 DISPARAISSENT :
--    → Le problème venait des politiques RLS
--    → Nous créerons des politiques sécurisées qui fonctionnent
-- 
-- ❌ Si les erreurs 406/400 PERSISTENT :
--    → Le problème ne vient PAS des politiques RLS
--    → Le problème vient d'autre chose (colonnes, format, session, etc.)
--    → Nous investiguerons d'autres causes
-- 
-- Après le test, exécutez le script suivant pour restaurer des politiques sécurisées
-- ============================================
