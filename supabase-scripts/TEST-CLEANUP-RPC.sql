-- ============================================================================
-- TEST - Vérifier si la fonction RPC cleanup_test_data() existe
-- ============================================================================
-- Ce script teste si la fonction RPC est installée et fonctionne
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Ouvrez Supabase Dashboard → SQL Editor
-- 2. Copiez-collez TOUT ce fichier
-- 3. Cliquez sur "Run"
-- ============================================================================

-- 1. Vérifier si la fonction existe
DO $$
BEGIN
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DE LA FONCTION RPC cleanup_test_data()';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Vérifier l'existence de la fonction
  IF EXISTS (
    SELECT 1 
    FROM pg_proc 
    WHERE proname = 'cleanup_test_data'
  ) THEN
    RAISE NOTICE E'\n✅ La fonction cleanup_test_data() EXISTE';
  ELSE
    RAISE NOTICE E'\n❌ La fonction cleanup_test_data() N''EXISTE PAS';
    RAISE NOTICE E'\n📋 INSTALLATION REQUISE:';
    RAISE NOTICE '   1. Ouvrez le fichier: supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql';
    RAISE NOTICE '   2. Copiez-collez tout le contenu dans cet éditeur SQL';
    RAISE NOTICE '   3. Cliquez sur "Run"';
  END IF;
END $$;

-- 2. Si la fonction existe, tester son exécution
DO $$
DECLARE
  test_result JSON;
  cleaned_count INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM pg_proc 
    WHERE proname = 'cleanup_test_data'
  ) THEN
    RAISE NOTICE E'\n🧪 TEST D''EXÉCUTION DE LA FONCTION...';
    
    -- Exécuter la fonction
    SELECT cleanup_test_data() INTO test_result;
    
    -- Extraire le nombre de données nettoyées
    cleaned_count := (test_result->>'cleaned')::INTEGER;
    
    RAISE NOTICE E'\n✅ Fonction exécutée avec succès';
    RAISE NOTICE '📊 Résultat:';
    RAISE NOTICE '   - Données nettoyées: %', cleaned_count;
    RAISE NOTICE '   - Résumé: %', test_result->>'summary';
    
    -- Afficher les détails
    RAISE NOTICE E'\n📋 Détails par type:';
    RAISE NOTICE '   - Organisations: %', (test_result->'details'->>'organizations')::INTEGER;
    RAISE NOTICE '   - Notes: %', (test_result->'details'->>'notes')::INTEGER;
    RAISE NOTICE '   - Véhicules: %', (test_result->'details'->>'vehicles')::INTEGER;
    RAISE NOTICE '   - Clients: %', (test_result->'details'->>'clients')::INTEGER;
    RAISE NOTICE '   - Chauffeurs: %', (test_result->'details'->>'drivers')::INTEGER;
    RAISE NOTICE '   - Interventions: %', (test_result->'details'->>'interventions')::INTEGER;
    
    -- Vérifier les erreurs
    IF json_array_length(test_result->'errors') > 0 THEN
      RAISE WARNING E'\n⚠️ Erreurs détectées: %', test_result->'errors';
    ELSE
      RAISE NOTICE E'\n✅ Aucune erreur';
    END IF;
    
    RAISE NOTICE E'\n════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ TEST TERMINÉ';
    RAISE NOTICE '════════════════════════════════════════════════════════';
  END IF;
END $$;

-- 3. Vérifier les données de test restantes
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  client_count INTEGER;
  driver_count INTEGER;
  intervention_count INTEGER;
BEGIN
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DES DONNÉES DE TEST RESTANTES';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Compter les organisations de test
  SELECT COUNT(*) INTO org_count
  FROM organizations
  WHERE name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR name ILIKE 'TEST_TEMP_ORG_%'
     OR name ILIKE 'TEST_PERMISSION_CHECK_%';
  
  -- Compter les notes de test
  SELECT COUNT(*) INTO note_count
  FROM notes
  WHERE title ILIKE 'TEST_%'
     OR title ILIKE 'TEST_DELETE_%'
     OR title ILIKE 'TEST_DIAGNOSTIC_%';
  
  -- Compter les véhicules de test
  SELECT COUNT(*) INTO vehicle_count
  FROM vehicles
  WHERE immatriculation ILIKE 'TEST_%'
     OR immatriculation ILIKE 'TEST_TEMP_%'
     OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%';
  
  -- Compter les clients de test
  SELECT COUNT(*) INTO client_count
  FROM clients
  WHERE nom ILIKE 'Test_%';
  
  -- Compter les chauffeurs de test
  SELECT COUNT(*) INTO driver_count
  FROM drivers
  WHERE nom ILIKE 'Test_%';
  
  -- Compter les interventions de test
  SELECT COUNT(*) INTO intervention_count
  FROM interventions
  WHERE description ILIKE '%Test diagnostic%';
  
  RAISE NOTICE E'\n📊 Données de test détectées:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - Clients: %', client_count;
  RAISE NOTICE '   - Chauffeurs: %', driver_count;
  RAISE NOTICE '   - Interventions: %', intervention_count;
  
  DECLARE
    total_count INTEGER := org_count + note_count + vehicle_count + client_count + driver_count + intervention_count;
  BEGIN
    IF total_count > 0 THEN
      RAISE WARNING E'\n⚠️ % donnée(s) de test détectée(s)', total_count;
      RAISE NOTICE E'\n💡 SOLUTION:';
      IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'cleanup_test_data') THEN
        RAISE NOTICE '   La fonction cleanup_test_data() existe.';
        RAISE NOTICE '   Exécutez: SELECT cleanup_test_data();';
      ELSE
        RAISE NOTICE '   Installez la fonction RPC via INSTALL-CLEANUP-RPC-NOW.sql';
      END IF;
    ELSE
      RAISE NOTICE E'\n✅ Aucune donnée de test détectée';
    END IF;
  END;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
