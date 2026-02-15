# Configuration Edge Function cleanup-test-data

## Problème d'Authentification 401

Si vous rencontrez une erreur `401 (Unauthorized)` lors de l'appel de l'Edge Function, cela peut être dû à la configuration Supabase.

## Solutions

### Option 1 : Configurer l'authentification dans Supabase Dashboard

1. Allez dans votre projet Supabase : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
2. Edge Functions > cleanup-test-data
3. Vérifiez les paramètres d'authentification
4. Assurez-vous que l'Edge Function accepte les requêtes avec `apikey` dans les headers

### Option 2 : Utiliser la méthode normale (fallback automatique)

L'application utilise automatiquement la méthode normale si l'Edge Function échoue. Cette méthode fonctionne mais peut être limitée par RLS pour certaines données.

### Option 3 : Vérifier les secrets Supabase

Assurez-vous que `SUPABASE_SERVICE_ROLE_KEY` est bien configuré dans les secrets Supabase :
1. Dashboard > Project Settings > Edge Functions > Secrets
2. Vérifiez que `SUPABASE_SERVICE_ROLE_KEY` est défini

## Test de l'Edge Function

Pour tester manuellement l'Edge Function :

```bash
curl -X POST https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-test-data \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "apikey: YOUR_ANON_KEY" \
  -H "Content-Type: application/json"
```

## Note

L'Edge Function utilise la clé de service pour contourner RLS, donc elle devrait fonctionner même si l'authentification utilisateur échoue. Si vous obtenez toujours 401, c'est que Supabase bloque l'accès avant l'exécution du code.
