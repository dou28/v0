# 🔄 Mise à Jour de la Fonction RPC cleanup_test_data()

## ⚠️ PROBLÈME

La fonction RPC actuelle ne supprime pas l'organisation "test" (en minuscules) car elle ne correspond pas aux patterns `TEST_%`.

## ✅ SOLUTION

Mettre à jour la fonction RPC pour inclure aussi les organisations/notes nommées "test" (en minuscules).

## 📋 INSTRUCTIONS

1. **Ouvrez le Dashboard Supabase** :
   https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

2. **Copiez le contenu de** :
   `supabase-scripts/cleanup-test-data-rpc.sql`

3. **Collez dans l'éditeur SQL** et cliquez sur **"Run"**

La fonction sera mise à jour avec `CREATE OR REPLACE FUNCTION`, donc elle remplacera l'ancienne version.

## ✅ Vérification

Après mise à jour, exécutez :
```sql
SELECT cleanup_test_data();
```

Vous devriez voir l'organisation "test" supprimée.
