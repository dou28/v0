-- ============================================================================
-- FONCTION RPC FINALE - Suppression FORCÉE de toutes les données de test
-- ============================================================================
-- Cette fonction utilise SECURITY DEFINER pour contourner TOUTES les politiques RLS
-- Elle supprime toutes les données contenant "TEST" avec patterns ultra-larges
-- ============================================================================

-- Supprimer l'ancienne fonction si elle existe
DROP FUNCTION IF EXISTS force_cleanup_all_test_data_final();

-- Créer la fonction avec SECURITY DEFINER (contourne RLS)
CREATE OR REPLACE FUNCTION force_cleanup_all_test_data_final()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  org_count INTEGER := 0;
  note_count INTEGER := 0;
  vehicle_count INTEGER := 0;
  client_count INTEGER := 0;
  driver_count INTEGER := 0;
  intervention_count INTEGER := 0;
  member_count INTEGER := 0;
  total_cleaned INTEGER := 0;
  errors_array TEXT[] := ARRAY[]::TEXT[];
BEGIN
  RAISE NOTICE E'\n🧹 NETTOYAGE FORCÉ - Suppression de TOUTES les données de test...';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- 1. Supprimer les membres des organisations de test (en premier - CRITIQUE)
  BEGIN
    WITH deleted_members AS (
      DELETE FROM organization_members
      WHERE organization_id IN (
        SELECT id FROM organizations
        WHERE name ILIKE '%TEST%'
           OR UPPER(name) LIKE '%TEST%'
           OR LOWER(name) LIKE '%test%'
           OR name ~* 'test'
           OR name LIKE '%Test%'
           OR name LIKE '%test%'
      )
      RETURNING id
    )
    SELECT COUNT(*) INTO member_count FROM deleted_members;
    
    total_cleaned := total_cleaned + COALESCE(member_count, 0);
    RAISE NOTICE '   ✅ Membres supprimés: %', COALESCE(member_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur membres: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur membres: %', SQLERRM;
  END;
  
  -- 2. Supprimer les organisations de test (patterns ultra-larges)
  BEGIN
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE '%TEST%'
         OR UPPER(name) LIKE '%TEST%'
         OR LOWER(name) LIKE '%test%'
         OR name ~* 'test'
         OR name LIKE '%Test%'
         OR name LIKE '%test%'
         OR name SIMILAR TO '%[Tt][Ee][Ss][Tt]%'
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
    RAISE NOTICE '   ✅ Organisations supprimées: %', COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur organisations: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur organisations: %', SQLERRM;
  END;
  
  -- 3. Supprimer les notes de test (patterns ultra-larges)
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE '%TEST%'
         OR UPPER(title) LIKE '%TEST%'
         OR LOWER(title) LIKE '%test%'
         OR title ~* 'test'
         OR title LIKE '%Test%'
         OR title LIKE '%test%'
         OR title SIMILAR TO '%[Tt][Ee][Ss][Tt]%'
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
    RAISE NOTICE '   ✅ Notes supprimées: %', COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur notes: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur notes: %', SQLERRM;
  END;
  
  -- 4. Supprimer les véhicules de test (patterns ultra-larges)
  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE '%TEST%'
         OR UPPER(immatriculation) LIKE '%TEST%'
         OR LOWER(immatriculation) LIKE '%test%'
         OR immatriculation ~* 'test'
         OR immatriculation LIKE '%Test%'
         OR immatriculation LIKE '%test%'
         OR immatriculation SIMILAR TO '%[Tt][Ee][Ss][Tt]%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
    RAISE NOTICE '   ✅ Véhicules supprimés: %', COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur véhicules: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur véhicules: %', SQLERRM;
  END;
  
  -- 5. Supprimer les clients de test (patterns ultra-larges)
  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE '%TEST%'
         OR UPPER(nom) LIKE '%TEST%'
         OR LOWER(nom) LIKE '%test%'
         OR nom ~* 'test'
         OR nom LIKE '%Test%'
         OR nom LIKE '%test%'
         OR nom SIMILAR TO '%[Tt][Ee][Ss][Tt]%'
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
    RAISE NOTICE '   ✅ Clients supprimés: %', COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur clients: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur clients: %', SQLERRM;
  END;
  
  -- 6. Supprimer les chauffeurs de test (patterns ultra-larges)
  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE '%TEST%'
         OR prenom ILIKE '%TEST%'
         OR UPPER(nom) LIKE '%TEST%'
         OR UPPER(prenom) LIKE '%TEST%'
         OR LOWER(nom) LIKE '%test%'
         OR LOWER(prenom) LIKE '%test%'
         OR nom ~* 'test'
         OR prenom ~* 'test'
         OR nom LIKE '%Test%'
         OR prenom LIKE '%Test%'
         OR nom LIKE '%test%'
         OR prenom LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
    RAISE NOTICE '   ✅ Chauffeurs supprimés: %', COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur chauffeurs: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur chauffeurs: %', SQLERRM;
  END;
  
  -- 7. Supprimer les interventions de test (patterns ultra-larges)
  BEGIN
    WITH deleted_interventions AS (
      DELETE FROM interventions
      WHERE description ILIKE '%TEST%'
         OR type ILIKE '%TEST%'
         OR UPPER(description) LIKE '%TEST%'
         OR UPPER(type) LIKE '%TEST%'
         OR LOWER(description) LIKE '%test%'
         OR LOWER(type) LIKE '%test%'
         OR description ~* 'test'
         OR type ~* 'test'
         OR description LIKE '%Test%'
         OR type LIKE '%Test%'
         OR description LIKE '%test%'
         OR type LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO intervention_count FROM deleted_interventions;
    
    total_cleaned := total_cleaned + COALESCE(intervention_count, 0);
    RAISE NOTICE '   ✅ Interventions supprimées: %', COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur interventions: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur interventions: %', SQLERRM;
  END;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ NETTOYAGE TERMINÉ: % donnée(s) supprimée(s)', total_cleaned;
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Retourner le résultat en JSON
  RETURN json_build_object(
    'success', true,
    'cleaned', total_cleaned,
    'errors', errors_array,
    'summary', CASE 
      WHEN array_length(errors_array, 1) > 0 THEN
        total_cleaned || ' donnée(s) supprimée(s), ' || array_length(errors_array, 1) || ' erreur(s)'
      ELSE
        total_cleaned || ' donnée(s) supprimée(s) avec succès'
    END,
    'details', json_build_object(
      'organizations', org_count,
      'notes', note_count,
      'vehicles', vehicle_count,
      'clients', client_count,
      'drivers', driver_count,
      'interventions', intervention_count,
      'members', member_count
    )
  );
END;
$$;

-- Donner les permissions d'exécution à authenticated
GRANT EXECUTE ON FUNCTION force_cleanup_all_test_data_final() TO authenticated;
GRANT EXECUTE ON FUNCTION force_cleanup_all_test_data_final() TO anon;

-- Vérification
DO $$
BEGIN
  RAISE NOTICE E'\n✅ Fonction RPC force_cleanup_all_test_data_final() créée avec succès !';
  RAISE NOTICE '   Cette fonction contourne RLS avec SECURITY DEFINER';
  RAISE NOTICE '   Elle supprime TOUTES les données contenant "TEST" avec patterns ultra-larges';
  RAISE NOTICE E'\n💡 Pour l''utiliser:';
  RAISE NOTICE '   SELECT force_cleanup_all_test_data_final();';
END $$;

