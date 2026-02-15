# Fonction RPC cleanup_test_data()

## Installation

Pour installer la fonction RPC qui nettoie les données de test avec permissions admin :

1. Allez dans votre projet Supabase : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
2. SQL Editor > New Query
3. Copiez-collez le contenu de `cleanup-test-data-rpc.sql`
4. Exécutez la requête

## Utilisation

La fonction est automatiquement appelée depuis `DiagnosticCenter.tsx` lors de la "Réparation Magique".

Elle supprime :
- Organisations de test (TEST_%, TEST_PERMISSIONS_%, TEST_DIAGNOSTIC_%, etc.)
- Notes de test (TEST_%, TEST_DELETE_%, TEST_DIAGNOSTIC_%)
- Véhicules de test (TEST_%, TEST_TEMP_%, TEST_TEMP_MODIFIED_%)
- Clients de test (Test_%)
- Chauffeurs de test (Test_%)
- Interventions de test (description contient "Test diagnostic")

## Avantages par rapport à l'Edge Function

- ✅ Pas de problème CORS
- ✅ Pas de problème d'authentification 401
- ✅ Plus simple à déployer (juste un script SQL)
- ✅ Utilise SECURITY DEFINER pour contourner RLS
- ✅ Appel direct via `supabase.rpc()`

## Sécurité

- La fonction utilise `SECURITY DEFINER` pour exécuter avec les permissions du créateur
- Elle ne supprime que les données correspondant aux patterns de test
- Elle retourne un résumé détaillé des opérations
