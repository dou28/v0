-- ============================================================================
-- NETTOYAGE FORCÉ - Toutes les données de test (contourne RLS)
-- ============================================================================
-- Ce script supprime TOUTES les données de test, même celles protégées par RLS
-- Utilise SECURITY DEFINER pour contourner les restrictions
-- ============================================================================

-- Fonction RPC pour nettoyage forcé avec SECURITY DEFINER
CREATE OR REPLACE FUNCTION force_cleanup_all_test_data()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  total_cleaned INTEGER := 0;
  errors_array TEXT[] := ARRAY[]::TEXT[];
  org_count INTEGER := 0;
  note_count INTEGER := 0;
  vehicle_count INTEGER := 0;
  client_count INTEGER := 0;
  driver_count INTEGER := 0;
  intervention_count INTEGER := 0;
  member_count INTEGER := 0;
BEGIN
  RAISE NOTICE E'\n🧹 NETTOYAGE FORCÉ - Toutes les données de test...';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- 1. Supprimer les membres des organisations de test (en premier)
  BEGIN
    WITH deleted_members AS (
      DELETE FROM organization_members
      WHERE organization_id IN (
        SELECT id FROM organizations
        WHERE name ILIKE '%TEST%'
           OR name ILIKE 'TEST_%'
           OR name ILIKE 'TEST_PERMISSIONS_%'
           OR name ILIKE 'TEST_DIAGNOSTIC_%'
           OR name ILIKE 'TEST_TEMP_ORG_%'
           OR name ILIKE 'TEST_PERMISSION_CHECK_%'
           OR LOWER(name) = 'test'
      )
      RETURNING id
    )
    SELECT COUNT(*) INTO member_count FROM deleted_members;
    
    RAISE NOTICE '   ✅ Membres d''organisations de test: % supprimé(s)', COALESCE(member_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression membres: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur membres: %', SQLERRM;
  END;
  
  -- 2. Supprimer les organisations de test
  BEGIN
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE '%TEST%'
         OR name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
         OR LOWER(name) = 'test'
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
    RAISE NOTICE '   ✅ Organisations: % supprimée(s)', COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression organisations: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur organisations: %', SQLERRM;
  END;
  
  -- 3. Supprimer les notes de test
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE '%TEST%'
         OR title ILIKE 'TEST_%'
         OR title ILIKE 'TEST_DELETE_%'
         OR title ILIKE 'TEST_DIAGNOSTIC_%'
         OR LOWER(title) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
    RAISE NOTICE '   ✅ Notes: % supprimée(s)', COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression notes: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur notes: %', SQLERRM;
  END;
  
  -- 4. Supprimer les véhicules de test
  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE '%TEST%'
         OR immatriculation ILIKE 'TEST_%'
         OR immatriculation ILIKE 'TEST_TEMP_%'
         OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
    RAISE NOTICE '   ✅ Véhicules: % supprimé(s)', COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression véhicules: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur véhicules: %', SQLERRM;
  END;
  
  -- 5. Supprimer les clients de test
  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE '%TEST%'
         OR nom ILIKE 'Test_%'
         OR LOWER(nom) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
    RAISE NOTICE '   ✅ Clients: % supprimé(s)', COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression clients: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur clients: %', SQLERRM;
  END;
  
  -- 6. Supprimer les chauffeurs de test
  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE '%TEST%'
         OR prenom ILIKE '%TEST%'
         OR nom ILIKE 'Test_%'
         OR prenom ILIKE 'Test_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
    RAISE NOTICE '   ✅ Chauffeurs: % supprimé(s)', COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression chauffeurs: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur chauffeurs: %', SQLERRM;
  END;
  
  -- 7. Supprimer les interventions de test
  BEGIN
    WITH deleted_interventions AS (
      DELETE FROM interventions
      WHERE description ILIKE '%TEST%'
         OR type ILIKE '%TEST%'
         OR LOWER(description) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO intervention_count FROM deleted_interventions;
    
    total_cleaned := total_cleaned + COALESCE(intervention_count, 0);
    RAISE NOTICE '   ✅ Interventions: % supprimée(s)', COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur suppression interventions: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur interventions: %', SQLERRM;
  END;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ NETTOYAGE TERMINÉ: % donnée(s) supprimée(s)', total_cleaned;
  IF array_length(errors_array, 1) > 0 THEN
    RAISE WARNING '⚠️  % erreur(s) rencontrée(s)', array_length(errors_array, 1);
  END IF;
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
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
      'interventions', COALESCE(intervention_count, 0),
      'members', COALESCE(member_count, 0)
    )
  );
END;
$$;

-- Exécuter la fonction immédiatement
SELECT force_cleanup_all_test_data() AS result;

