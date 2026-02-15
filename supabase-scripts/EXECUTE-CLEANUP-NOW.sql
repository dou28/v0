-- ============================================================================
-- EXÉCUTION IMMÉDIATE - Nettoyage des données de test
-- ============================================================================
-- Ce script exécute directement la fonction RPC cleanup_test_data()
-- et affiche le résultat détaillé
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Ouvrez Supabase Dashboard → SQL Editor
-- 2. Copiez-collez TOUT ce fichier
-- 3. Cliquez sur "Run"
-- ============================================================================

-- Vérifier d'abord si la fonction existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_proc 
    WHERE proname = 'cleanup_test_data'
  ) THEN
    RAISE EXCEPTION '❌ La fonction cleanup_test_data() n''existe pas. Exécutez d''abord INSTALL-CLEANUP-RPC-NOW.sql';
  END IF;
END $$;

-- Exécuter la fonction et afficher le résultat
SELECT 
  cleanup_test_data() AS result;

-- Afficher un message de confirmation
DO $$
DECLARE
  cleanup_result JSON;
  cleaned_count INTEGER;
BEGIN
  -- Exécuter la fonction
  SELECT cleanup_test_data() INTO cleanup_result;
  
  -- Extraire le nombre de données nettoyées
  cleaned_count := (cleanup_result->>'cleaned')::INTEGER;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '🧹 NETTOYAGE TERMINÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Résultat:';
  RAISE NOTICE '   - Données nettoyées: %', cleaned_count;
  RAISE NOTICE '   - Résumé: %', cleanup_result->>'summary';
  
  IF cleaned_count > 0 THEN
    RAISE NOTICE E'\n✅ % donnée(s) de test supprimée(s) avec succès !', cleaned_count;
    RAISE NOTICE E'\n📋 Détails par type:';
    RAISE NOTICE '   - Organisations: %', (cleanup_result->'details'->>'organizations')::INTEGER;
    RAISE NOTICE '   - Notes: %', (cleanup_result->'details'->>'notes')::INTEGER;
    RAISE NOTICE '   - Véhicules: %', (cleanup_result->'details'->>'vehicles')::INTEGER;
    RAISE NOTICE '   - Clients: %', (cleanup_result->'details'->>'clients')::INTEGER;
    RAISE NOTICE '   - Chauffeurs: %', (cleanup_result->'details'->>'drivers')::INTEGER;
    RAISE NOTICE '   - Interventions: %', (cleanup_result->'details'->>'interventions')::INTEGER;
  ELSE
    RAISE WARNING E'\n⚠️ Aucune donnée de test supprimée (cleaned: 0)';
    RAISE NOTICE E'\n💡 Causes possibles:';
    RAISE NOTICE '   1. Les données de test ne correspondent pas aux patterns attendus';
    RAISE NOTICE '   2. Les données ont déjà été supprimées';
    RAISE NOTICE '   3. Les noms des données sont différents (pas TEST_*, etc.)';
    RAISE NOTICE E'\n🔍 Pour vérifier, exécutez:';
    RAISE NOTICE '   SELECT name FROM organizations WHERE name ILIKE ''%TEST%'';';
    RAISE NOTICE '   SELECT title FROM notes WHERE title ILIKE ''%TEST%'';';
  END IF;
  
  -- Vérifier les erreurs
  IF json_array_length(cleanup_result->'errors') > 0 THEN
    RAISE WARNING E'\n⚠️ Erreurs détectées: %', cleanup_result->'errors';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
