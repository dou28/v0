# 🔐 Vérification des Secrets Edge Function

## ⚠️ Problème : Erreur 401 (Unauthorized)

L'Edge Function `force-cleanup-test-data` retourne une erreur 401. Cela signifie que les secrets Supabase ne sont pas correctement configurés.

## ✅ Solution : Configurer les Secrets

### 1. Ouvrir le Dashboard Supabase

**Lien direct** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions

### 2. Configurer les Secrets

1. Cliquez sur **"force-cleanup-test-data"** dans la liste des fonctions
2. Allez dans l'onglet **"Settings"** ou **"Secrets"**
3. Ajoutez les secrets suivants :

```
SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzM3MzY5NywiZXhwIjoyMDgyOTQ5Njk3fQ.ozJ3BGXHHn-Wuj9FomdF6vVdg08zytn3F03qWTsXS-8
```

### 3. Redéployer la Fonction (Optionnel)

Après avoir configuré les secrets, vous pouvez redéployer la fonction :

```bash
cd "Gestion MCO/gestion-mco"
npx supabase functions deploy force-cleanup-test-data
```

### 4. Vérifier

1. Retournez dans l'application
2. Allez dans **DiagnosticCenter**
3. Cliquez sur **"Réparation Magique"**
4. L'Edge Function devrait maintenant fonctionner ✅

## 📋 Note

Les secrets sont stockés de manière sécurisée dans Supabase et ne sont jamais exposés au client.
