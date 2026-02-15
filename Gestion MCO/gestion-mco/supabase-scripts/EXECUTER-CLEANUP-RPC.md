# 🚀 EXÉCUTION IMMÉDIATE - Fonction RPC cleanup_test_data()

## Méthode 1 : Via Dashboard Supabase (RECOMMANDÉ)

1. **Ouvrez votre projet Supabase** :
   https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb

2. **Allez dans SQL Editor** :
   - Menu de gauche > SQL Editor
   - Cliquez sur "New Query"

3. **Copiez-collez le script suivant** :

```sql
-- Fonction SQL RPC pour nettoyer les données de test
CREATE OR REPLACE FUNCTION cleanup_test_data()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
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
  -- 1. Nettoyer les organisations de test
  BEGIN
    DELETE FROM organization_members
    WHERE organization_id IN (
      SELECT id FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
    );
    
    WITH deleted_orgs AS (
      DELETE FROM organizations
      WHERE name ILIKE 'TEST_%'
         OR name ILIKE 'TEST_PERMISSIONS_%'
         OR name ILIKE 'TEST_DIAGNOSTIC_%'
         OR name ILIKE 'TEST_TEMP_ORG_%'
         OR name ILIKE 'TEST_PERMISSION_CHECK_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO org_count FROM deleted_orgs;
    
    total_cleaned := total_cleaned + COALESCE(org_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage organisations: ' || SQLERRM);
  END;

  -- 2. Nettoyer les notes de test
  BEGIN
    WITH deleted_notes AS (
      DELETE FROM notes
      WHERE title ILIKE 'TEST_%'
         OR title ILIKE 'TEST_DELETE_%'
         OR title ILIKE 'TEST_DIAGNOSTIC_%'
      RETURNING id
    )
    SELECT COUNT(*) INTO note_count FROM deleted_notes;
    
    total_cleaned := total_cleaned + COALESCE(note_count, 0);
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage notes: ' || SQLERRM);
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
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage véhicules: ' || SQLERRM);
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
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage clients: ' || SQLERRM);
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
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage chauffeurs: ' || SQLERRM);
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
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage interventions: ' || SQLERRM);
  END;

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
```

4. **Cliquez sur "Run"** (ou Ctrl+Enter)

5. **Vérifiez le résultat** : Vous devriez voir "Success. No rows returned"

## Méthode 2 : Via Supabase CLI (si migrations synchronisées)

```bash
supabase db push
```

## Vérification

Après l'exécution, la fonction sera disponible et sera automatiquement appelée lors de la "Réparation Magique".

## Test manuel

Pour tester la fonction manuellement dans le SQL Editor :

```sql
SELECT cleanup_test_data();
```

Cela devrait retourner un JSON avec le nombre de données nettoyées.
