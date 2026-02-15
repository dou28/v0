-- ============================================
-- SCRIPT SQL POUR DÉSACTIVER RLS TEMPORAIREMENT
-- UNIQUEMENT POUR TESTER SI LE PROBLÈME VIENT DE RLS
-- Généré le 24/01/2026
-- ============================================
-- ⚠️ ATTENTION : Ce script désactive RLS pour tester
-- RÉACTIVEZ RLS après le test avec le script suivant !
-- ============================================

-- ============================================
-- PARTIE 1: Désactiver RLS temporairement
-- ============================================

ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTIE 2: Vérification
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');

-- ============================================
-- PARTIE 3: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après avoir exécuté ce script :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- 
-- Si les erreurs 406 disparaissent, le problème vient des politiques RLS
-- Si les erreurs 406 persistent, le problème vient d'autre chose
-- (colonnes manquantes, format des données, etc.)
-- 
-- IMPORTANT : RÉACTIVEZ RLS après le test avec le script suivant !
-- ============================================
