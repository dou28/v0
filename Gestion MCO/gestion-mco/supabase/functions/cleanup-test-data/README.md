# Edge Function: Cleanup Test Data

Cette Edge Function permet de supprimer les données de test en contournant les politiques RLS en utilisant la clé de service Supabase.

## Déploiement

Pour déployer cette fonction sur Supabase :

```bash
# Depuis la racine du projet
cd "Gestion MCO/gestion-mco"

# Déployer la fonction
supabase functions deploy cleanup-test-data
```

## Utilisation

La fonction est automatiquement appelée depuis `DiagnosticCenter.tsx` lors de la "Réparation Magique".

Elle supprime :
- Organisations de test (TEST_%, TEST_PERMISSIONS_%, TEST_DIAGNOSTIC_%, etc.)
- Notes de test (TEST_%, TEST_DELETE_%, TEST_DIAGNOSTIC_%)
- Véhicules de test (TEST_%, TEST_TEMP_%, TEST_TEMP_MODIFIED_%)
- Clients de test (Test_%)
- Chauffeurs de test (Test_%)
- Interventions de test (description contient "Test diagnostic")

## Sécurité

- La fonction vérifie que l'utilisateur est authentifié via le token JWT
- Utilise la clé de service Supabase pour contourner RLS (uniquement pour les données de test)
- Ne supprime que les données correspondant aux patterns de test

## Variables d'environnement requises

- `SUPABASE_URL` : URL de votre projet Supabase
- `SUPABASE_SERVICE_ROLE_KEY` : Clé de service (définie automatiquement dans Supabase)
