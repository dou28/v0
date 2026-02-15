-- ============================================================================
-- EXÉCUTION SIMPLE - Nettoyage des données de test
-- ============================================================================
-- Ce script exécute directement la fonction RPC cleanup_test_data()
-- Version simplifiée sans messages détaillés
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Ouvrez Supabase Dashboard → SQL Editor
-- 2. Copiez-collez ce code
-- 3. Cliquez sur "Run"
-- ============================================================================

SELECT cleanup_test_data() AS result;
