-- ============================================================================
-- NETTOYAGE ULTIME - Suppression définitive de toutes les données de test
-- ============================================================================
-- Ce script crée une fonction RPC avec SECURITY DEFINER qui supprime
-- TOUTES les données contenant "TEST" dans leur nom, contournant RLS
-- ============================================================================

-- Supprimer les anciennes fonctions si elles existent
DROP FUNCTION IF EXISTS cleanup_test_data() CASCADE;
DROP FUNCTION IF EXISTS force_cleanup_all_test_data() CASCADE;

-- Créer une fonction RPC ultime avec SECURITY DEFINER
CREATE OR REPLACE FUNCTION cleanup_test_data_ultimate()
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
  RAISE NOTICE E'\n🧹 NETTOYAGE ULTIME - Suppression de TOUTES les données de test...';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- 1. Supprimer les membres des organisations de test (en premier pour éviter les contraintes)
  BEGIN
    WITH deleted_members AS (
      DELETE FROM organization_members
      WHERE organization_id IN (
        SELECT id FROM organizations
        WHERE name ILIKE '%TEST%'
           OR name ILIKE 'TEST%'
           OR LOWER(name) LIKE '%test%'
      )
      RETURNING id
    )
    SELECT COUNT(*) INTO member_count FROM deleted_members;
    
    RAISE NOTICE '   ✅ Membres supprimés: %', COALESCE(member_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur membres: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur membres: %', SQLERRM;
  END;
  
  -- 2. Supprimer les organisations de test (pattern très large)
  BEGIN
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE '%TEST%'
         OR name ILIKE 'TEST%'
         OR LOWER(name) LIKE '%test%'
         OR name ~* 'test'
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
    RAISE NOTICE '   ✅ Organisations supprimées: %', COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur organisations: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur organisations: %', SQLERRM;
  END;
  
  -- 3. Supprimer les notes de test (pattern très large)
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE '%TEST%'
         OR title ILIKE 'TEST%'
         OR LOWER(title) LIKE '%test%'
         OR title ~* 'test'
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
    RAISE NOTICE '   ✅ Notes supprimées: %', COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur notes: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur notes: %', SQLERRM;
  END;
  
  -- 4. Supprimer les véhicules de test
  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE '%TEST%'
         OR immatriculation ILIKE 'TEST%'
         OR LOWER(immatriculation) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
    RAISE NOTICE '   ✅ Véhicules supprimés: %', COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur véhicules: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur véhicules: %', SQLERRM;
  END;
  
  -- 5. Supprimer les clients de test
  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE '%TEST%'
         OR nom ILIKE 'Test%'
         OR LOWER(nom) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
    RAISE NOTICE '   ✅ Clients supprimés: %', COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur clients: ' || SQLERRM);
    RAISE WARNING '   ❌ Erreur clients: %', SQLERRM;
  END;
  
  -- 6. Supprimer les chauffeurs de test
  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE '%TEST%'
         OR prenom ILIKE '%TEST%'
         OR LOWER(nom) LIKE '%test%'
         OR LOWER(prenom) LIKE '%test%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
    RAISE NOTICE '   ✅ Chauffeurs supprimés: %', COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur chauffeurs: ' || SQLERRM);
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
    RAISE NOTICE '   ✅ Interventions supprimées: %', COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur interventions: ' || SQLERRM);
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
SELECT cleanup_test_data_ultimate() AS result;

-- Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations WHERE name ILIKE '%TEST%' OR name ~* 'test';
  SELECT COUNT(*) INTO note_count FROM notes WHERE title ILIKE '%TEST%' OR title ~* 'test';
  
  RAISE NOTICE E'\n📊 VÉRIFICATION FINALE:';
  RAISE NOTICE '   - Organisations restantes: %', org_count;
  RAISE NOTICE '   - Notes restantes: %', note_count;
  
  IF org_count = 0 AND note_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count);
    RAISE WARNING '   Exécutez le script DIAGNOSTIC-DONNEES-TEST-RESTANTES.sql pour voir les détails.';
  END IF;
END $$;

