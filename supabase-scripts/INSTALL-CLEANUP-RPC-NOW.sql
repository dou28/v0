-- ============================================================================
-- INSTALLATION RAPIDE - Fonction RPC cleanup_test_data()
-- ============================================================================
-- Ce script installe ou met à jour la fonction RPC pour nettoyer les données de test
-- Utilise SECURITY DEFINER pour contourner RLS
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Ouvrez Supabase Dashboard → SQL Editor
-- 2. Copiez-collez TOUT ce fichier
-- 3. Cliquez sur "Run"
-- ============================================================================

-- Supprimer l'ancienne fonction si elle existe
DROP FUNCTION IF EXISTS cleanup_test_data() CASCADE;

-- Créer la fonction RPC complète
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
  RAISE NOTICE '🧹 Début du nettoyage des données de test...';
  
  -- 1. Nettoyer les organisations de test
  BEGIN
    -- Supprimer d'abord les membres
    DELETE FROM organization_members
    WHERE organization_id IN (
      SELECT id FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
         OR (LOWER(name) = 'test' AND created_at > NOW() - INTERVAL '30 days')
         OR (LOWER(name) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
    );
    
    -- Puis supprimer les organisations
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
         OR (LOWER(name) = 'test' AND created_at > NOW() - INTERVAL '30 days')
         OR (LOWER(name) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
    RAISE NOTICE '✅ Organisations nettoyées: %', COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage organisations: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage organisations: %', SQLERRM;
  END;

  -- 2. Nettoyer les notes de test
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE 'TEST_%'
         OR title ILIKE 'TEST_DELETE_%'
         OR title ILIKE 'TEST_DIAGNOSTIC_%'
         OR (LOWER(title) LIKE '%test%' AND created_at > NOW() - INTERVAL '7 days')
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
    RAISE NOTICE '✅ Notes nettoyées: %', COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage notes: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage notes: %', SQLERRM;
  END;

  -- 3. Nettoyer les véhicules de test
  BEGIN
    WITH deleted_vehicles AS (
      DELETE FROM vehicles
      WHERE immatriculation ILIKE 'TEST_%'
         OR immatriculation ILIKE 'TEST_TEMP_%'
         OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO vehicle_count FROM deleted_vehicles;
    
    total_cleaned := total_cleaned + COALESCE(vehicle_count, 0);
    RAISE NOTICE '✅ Véhicules nettoyés: %', COALESCE(vehicle_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage véhicules: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage véhicules: %', SQLERRM;
  END;

  -- 4. Nettoyer les clients de test
  BEGIN
    WITH deleted_clients AS (
      DELETE FROM clients
      WHERE nom ILIKE 'Test_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO client_count FROM deleted_clients;
    
    total_cleaned := total_cleaned + COALESCE(client_count, 0);
    RAISE NOTICE '✅ Clients nettoyés: %', COALESCE(client_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage clients: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage clients: %', SQLERRM;
  END;

  -- 5. Nettoyer les chauffeurs de test
  BEGIN
    WITH deleted_drivers AS (
      DELETE FROM drivers
      WHERE nom ILIKE 'Test_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO driver_count FROM deleted_drivers;
    
    total_cleaned := total_cleaned + COALESCE(driver_count, 0);
    RAISE NOTICE '✅ Chauffeurs nettoyés: %', COALESCE(driver_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage chauffeurs: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage chauffeurs: %', SQLERRM;
  END;

  -- 6. Nettoyer les interventions de test
  BEGIN
    WITH deleted_interventions AS (
      DELETE FROM interventions
      WHERE description ILIKE '%Test diagnostic%'
      RETURNING id
    )
    SELECT COUNT(*) INTO intervention_count FROM deleted_interventions;
    
    total_cleaned := total_cleaned + COALESCE(intervention_count, 0);
    RAISE NOTICE '✅ Interventions nettoyées: %', COALESCE(intervention_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage interventions: ' || SQLERRM);
    RAISE WARNING '❌ Erreur nettoyage interventions: %', SQLERRM;
  END;

  RAISE NOTICE '🎉 Nettoyage terminé: % donnée(s) supprimée(s)', total_cleaned;

  -- Retourner le résultat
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

-- Commentaire pour documentation
COMMENT ON FUNCTION cleanup_test_data() IS 
'Fonction RPC pour nettoyer toutes les données de test. Utilise SECURITY DEFINER pour contourner RLS. 
Peut être appelée via: supabase.rpc("cleanup_test_data")';

-- Vérification
DO $$
BEGIN
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ FONCTION RPC cleanup_test_data() INSTALLÉE AVEC SUCCÈS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📋 La fonction est maintenant disponible et peut être appelée via:';
  RAISE NOTICE '   supabase.rpc("cleanup_test_data")';
  RAISE NOTICE E'\n🔧 Elle contourne RLS avec SECURITY DEFINER';
  RAISE NOTICE '🧹 Elle nettoie toutes les données de test (TEST_*, TEST_PERMISSIONS_*, etc.)';
END $$;
