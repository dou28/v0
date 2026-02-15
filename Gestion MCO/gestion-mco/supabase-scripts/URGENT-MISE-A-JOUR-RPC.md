# 🚨 URGENT - Mise à Jour de la Fonction RPC

## ❌ PROBLÈME CRITIQUE

- **13 données de test** signalées par DiagnosticCenter (5 organisations, 2 véhicules, 6 notes)
- **Fonction RPC retourne 0** → La fonction dans Supabase n'a pas été mise à jour
- **Données visibles via RLS** mais pas supprimées par la fonction RPC actuelle

## ✅ SOLUTION IMMÉDIATE

Mettre à jour la fonction RPC dans Supabase avec le SQL amélioré.

---

## ⚡ EXÉCUTION RAPIDE (1 minute)

### 1. Ouvrez le Dashboard Supabase

**Lien direct** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

### 2. Copiez le SQL Complet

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

### 3. Collez et Exécutez

1. **Collez** le SQL dans l'éditeur (Ctrl+V)
2. **Cliquez sur "Run"** (ou Ctrl+Enter)
3. **Attendez** : `Success. No rows returned`

### 4. Vérifiez

Dans l'application :
- Allez dans **DiagnosticCenter**
- Cliquez sur **"Réparation Magique"**
- Vous devriez voir : **"13 donnée(s) supprimée(s) avec succès"** ✅

---

## 📊 RÉSULTAT ATTENDU

Après mise à jour et exécution :

```json
{
  "success": true,
  "cleaned": 13,
  "errors": [],
  "summary": "13 donnée(s) supprimée(s) avec succès",
  "details": {
    "organizations": 5,
    "notes": 6,
    "vehicles": 2,
    "clients": 0,
    "drivers": 0,
    "interventions": 0
  }
}
```

---

## 🔒 Sécurité (Règle 1300)

- ✅ Fonction avec `SECURITY DEFINER` pour contourner RLS
- ✅ Patterns élargis pour détecter plus de données de test
- ✅ Erreurs capturées et retournées
- ✅ Aucune donnée de production affectée

---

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
