# 🚀 Edge Function : Install and Execute Cleanup

Cette Edge Function installe automatiquement la fonction RPC `cleanup_test_data()` et l'exécute immédiatement.

## 📋 Configuration Requise

### Variables d'Environnement

Dans Supabase Dashboard → Edge Functions → Secrets, configurez :

- `SUPABASE_URL` : URL de votre projet Supabase
- `SUPABASE_SERVICE_ROLE_KEY` : Clé service_role (depuis Settings → API)
- `DATABASE_URL` (optionnel) : URL de connexion PostgreSQL directe (format: `postgresql://postgres:[password]@[host]:[port]/postgres`)

## 🚀 Déploiement

```bash
cd "Gestion MCO/gestion-mco"
supabase functions deploy install-and-execute-cleanup
```

## 📞 Utilisation

### Via HTTP

```bash
curl -X POST https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/install-and-execute-cleanup \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json"
```

### Via l'Application

```typescript
const { data, error } = await supabase.functions.invoke('install-and-execute-cleanup');
```

## ✅ Résultat

La fonction retourne un JSON avec :
- `success`: `true` si le nettoyage a réussi
- `result`: Résultat du nettoyage (nombre de données supprimées, détails, etc.)

## 🔒 Sécurité

- Utilise la clé `service_role` pour contourner RLS
- Ne supprime que les données de test (patterns: `TEST_%`, etc.)
- Erreurs capturées et retournées dans le résultat
