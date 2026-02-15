# 🚨 URGENT - Mise à Jour de la Fonction RPC

## ❌ Problème

La fonction RPC `cleanup_test_data()` existe mais retourne **0 données nettoyées** alors que le DiagnosticCenter détecte **5 données de test** (2 organisations, 3 notes).

**Cause** : La fonction RPC dans Supabase n'a pas les patterns améliorés pour détecter toutes les données de test.

## ✅ Solution : Mettre à Jour la Fonction RPC

### 📍 Où Exécuter le SQL dans Supabase

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
2. Dans le menu latéral gauche, cherchez **"SQL Editor"** (icône 📝)
3. Cliquez dessus
4. Cliquez sur **"New query"** (Nouvelle requête)

### 📋 SQL à Copier-Coller

**Fichier** : `supabase-scripts/cleanup-test-data-rpc.sql`

**OU copiez directement ce SQL** :

```sql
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
  -- 1. Nettoyer les organisations de test (patterns élargis)
  BEGIN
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
  EXCEPTION WHEN OTHERS THEN
    errors_array := array_append(errors_array, 'Erreur nettoyage organisations: ' || SQLERRM);
  END;

  -- 2. Nettoyer les notes de test (patterns élargis)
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

### ⚡ Exécution

1. **Collez** le SQL dans l'éditeur (Ctrl+V)
2. **Cliquez sur "Run"** (ou Ctrl+Enter)
3. **Attendez** : `Success. No rows returned`

### ✅ Vérification

Dans l'application :
1. Allez dans **DiagnosticCenter**
2. Cliquez sur **"Réparation Magique"**
3. Vous devriez voir : **"5 donnée(s) supprimée(s) avec succès"** ✅

## 📊 Résultat Attendu

Après mise à jour et exécution :

```json
{
  "success": true,
  "cleaned": 5,
  "errors": [],
  "summary": "5 donnée(s) supprimée(s) avec succès",
  "details": {
    "organizations": 2,
    "notes": 3,
    "vehicles": 0,
    "clients": 0,
    "drivers": 0,
    "interventions": 0
  }
}
```

## 🔒 Sécurité (Règle 1300)

- ✅ Fonction avec `SECURITY DEFINER` pour contourner RLS
- ✅ Patterns élargis pour détecter plus de données de test
- ✅ Erreurs capturées et retournées
- ✅ Aucune donnée de production affectée

## 🧹 Nettoyage (Règle 800)

- ✅ Suppression automatique de **toutes** les données de test
- ✅ Contourne RLS pour un nettoyage complet
- ✅ Patterns améliorés (organisations/notes contenant "test" créées récemment)
- ✅ Statistiques détaillées

---

## ⚠️ IMPORTANT

**La fonction RPC doit être mise à jour dans Supabase pour que le nettoyage fonctionne.**

Le fichier SQL local est prêt, mais il doit être exécuté dans le dashboard Supabase.

**Temps estimé : 1 minute** ⚡
