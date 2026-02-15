# 🔧 Configuration des Variables d'Environnement

## Problème Actuel
Le serveur retourne "Invalid JWT" parce qu'il ne peut pas valider les tokens JWT envoyés par le client.

## Cause Probable
Les variables d'environnement côté serveur (Edge Function) ne correspondent pas à votre projet Supabase.

## 📋 Vérifications à Faire

### 1. Allez dans Supabase Dashboard
1. Ouvrez https://supabase.com/dashboard
2. Sélectionnez votre projet : `pqfatdcrzmvqlolnmxkb`

### 2. Récupérez les Variables d'Environnement
1. Allez dans **Settings** → **API**
2. Vous devriez voir :
   - **Project URL** : `https://pqfatdcrzmvqlolnmxkb.supabase.co`
   - **anon public** key (commence par `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)
   - **service_role** key (commence aussi par `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` mais DIFFÉRENT)

### 3. Vérifiez les Secrets de votre Edge Function
1. Dans Supabase Dashboard, allez dans **Edge Functions**
2. Cliquez sur **Settings** ou **Secrets**
3. Vérifiez que ces 3 variables sont définies :
   - `SUPABASE_URL` = `https://pqfatdcrzmvqlolnmxkb.supabase.co`
   - `SUPABASE_ANON_KEY` = votre clé anon (celle dans `/utils/supabase/info.tsx`)
   - `SUPABASE_SERVICE_ROLE_KEY` = votre clé service_role (depuis Settings → API)

### 4. Si les Variables Sont Incorrectes ou Manquantes
Mettez-les à jour dans **Edge Functions** → **Secrets** :

```bash
SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg
SUPABASE_SERVICE_ROLE_KEY=<VOTRE_CLE_SERVICE_ROLE>
```

### 5. Redéployez l'Edge Function
Après avoir mis à jour les secrets, vous devez **redéployer** l'Edge Function pour qu'elle prenne en compte les nouvelles variables.

## ⚠️ IMPORTANT : JWT Secret

Le problème "Invalid JWT" vient du fait que Supabase utilise un **JWT_SECRET** pour signer les tokens. 

Quand vous validez un JWT avec `supabaseAdmin.auth.getUser(token)`, Supabase vérifie la signature du token en utilisant le **JWT_SECRET** du projet.

**Si le serveur utilise les credentials d'un AUTRE projet Supabase**, la validation échouera avec "Invalid JWT".

## 🔍 Comment Vérifier

Dans votre `.env.local` (côté client), vous devriez avoir quelque chose comme :

```
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Ces valeurs doivent EXACTEMENT correspondre à celles dans les **Secrets de l'Edge Function**.

## 💡 Solution Alternative

Si vous ne pouvez pas accéder aux secrets de l'Edge Function, il existe une autre solution :

**Utiliser `SUPABASE_DB_URL`** pour vérifier que c'est bien le bon projet.

Dans votre console Supabase, vérifiez aussi **Settings** → **Database** et notez le **Database URL**.

---

**Envoyez-moi votre `.env.local` pour que je puisse confirmer que les valeurs sont correctes !**
