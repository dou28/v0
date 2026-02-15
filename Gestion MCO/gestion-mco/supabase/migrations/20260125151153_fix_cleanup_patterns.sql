-- ============================================================================
-- CORRECTION - Patterns de nettoyage des données de test
-- ============================================================================
-- Ce script améliore la fonction cleanup_test_data() pour détecter TOUTES les données de test
-- ============================================================================

-- Supprimer l'ancienne fonction
DROP FUNCTION IF EXISTS cleanup_test_data() CASCADE;

-- Créer la fonction RPC améliorée avec patterns étendus
CREATE OR REPLACE FUNCTION cleanup_test_data()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total_cleaned INTEGER := 0;
  errors_array TEXT[] := ARRAY[]::TEXT[];
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  client_count INTEGER;
  driver_count INTEGER;
  intervention_count INTEGER;
BEGIN
  RAISE NOTICE E'\n🧹 Début du nettoyage des données de test (patterns étendus)...';
  
  -- 1. Nettoyer les organisations de test (patterns étendus)
  BEGIN
    -- Supprimer d'abord les membres
    WITH deleted_members AS (
      DELETE FROM organization_members
      WHERE organization_id IN (
        SELECT id FROM organizations
        WHERE name ILIKE 'TEST_%'
           OR name ILIKE 'TEST_PERMISSIONS_%'
           OR name ILIKE 'TEST_DIAGNOSTIC_%'
           OR name ILIKE 'TEST_TEMP_ORG_%'
           OR name ILIKE 'TEST_PERMISSION_CHECK_%'
           OR name ILIKE '%TEST%'
           OR (LOWER(name) = 'test' AND created_at > NOW() - INTERVAL '30 days')
           OR (LOWER(name) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      )
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_members;
    
    -- Puis supprimer les organisations
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
         OR name ILIKE '%TEST%'
         OR (LOWER(name) = 'test' AND created_at > NOW() - INTERVAL '30 days')
         OR (LOWER(name) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
    
    RAISE NOTICE '   ✅ Organisations: % supprimée(s)', COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage organisations: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur organisations: %', SQLERRM;
  END;
  
  -- 2. Nettoyer les notes de test (patterns étendus)
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE 'TEST_%'
         OR title ILIKE 'TEST_DELETE_%'
         OR title ILIKE 'TEST_DIAGNOSTIC_%'
         OR title ILIKE '%TEST%'
         OR (LOWER(title) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
    
    RAISE NOTICE '   ✅ Notes: % supprimée(s)', COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage notes: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur notes: %', SQLERRM;
  END;
  
  -- 3. Nettoyer les véhicules de test
  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE 'TEST_%'
         OR immatriculation ILIKE 'TEST_TEMP_%'
         OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
         OR immatriculation ILIKE '%TEST%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
    
    RAISE NOTICE '   ✅ Véhicules: % supprimé(s)', COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage véhicules: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur véhicules: %', SQLERRM;
  END;
  
  -- 4. Nettoyer les clients de test
  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE 'Test_%'
         OR nom ILIKE '%TEST%'
         OR (LOWER(nom) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
    
    RAISE NOTICE '   ✅ Clients: % supprimé(s)', COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage clients: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur clients: %', SQLERRM;
  END;
  
  -- 5. Nettoyer les chauffeurs de test
  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE 'Test_%'
         OR prenom ILIKE 'Test_%'
         OR nom ILIKE '%TEST%'
         OR prenom ILIKE '%TEST%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
    
    RAISE NOTICE '   ✅ Chauffeurs: % supprimé(s)', COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage chauffeurs: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur chauffeurs: %', SQLERRM;
  END;
  
  -- 6. Nettoyer les interventions de test
  BEGIN
    WITH deleted_interventions AS (
      DELETE FROM interventions
      WHERE description ILIKE '%TEST%'
         OR type ILIKE '%TEST%'
         OR (LOWER(description) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO intervention_count FROM deleted_interventions;
    
    total_cleaned := total_cleaned + COALESCE(intervention_count, 0);
    
    RAISE NOTICE '   ✅ Interventions: % supprimée(s)', COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage interventions: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur interventions: %', SQLERRM;
  END;
  
  RAISE NOTICE E'\n✅ Nettoyage terminé: % donnée(s) supprimée(s)', total_cleaned;
  
  -- Retourner le résultat
  RETURN json_build_object(
    'success', true,
    'cleaned', total_cleaned,
    'errors', errors_array,
    'summary', total_cleaned || ' donnée(s) supprimée(s) avec succès',
    'details', json_build_object(
      'organizations', COALESCE(org_count, 0),
      'notes', COALESCE(note_count, 0),
      'vehicles', COALESCE(vehicle_count, 0),
      'clients', COALESCE(client_count, 0),
      'drivers', COALESCE(driver_count, 0),
      'interventions', COALESCE(intervention_count, 0)
    )
  );
END;
$$;

-- Exécuter la fonction pour tester
SELECT cleanup_test_data() AS result;

