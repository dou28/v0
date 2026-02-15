# 🔧 CORRECTION URGENTE - Variable R2_BUCKET_NAME

## ❌ Problème identifié

La variable d'environnement `R2_BUCKET_NAME` contient l'URL complète du dashboard Cloudflare au lieu du simple nom du bucket :

**INCORRECT (actuellement):**
```
R2_BUCKET_NAME=https://dash.cloudflare.com/5996fdb721151625137983402a033b9a/r2/default/buckets/fichiers-mon-site
```

**CORRECT (à configurer):**
```
R2_BUCKET_NAME=fichiers-mon-site
```

## ✅ Solution immédiate

### Étape 1 : Accéder aux variables d'environnement Supabase

1. Ouvrez votre projet Supabase : https://supabase.com/dashboard
2. Sélectionnez votre projet
3. Dans le menu latéral, cliquez sur **Settings** (Paramètres) ⚙️
4. Cliquez sur **Edge Functions**
5. Faites défiler jusqu'à la section **Secrets**

### Étape 2 : Modifier la variable R2_BUCKET_NAME

1. Trouvez la variable `R2_BUCKET_NAME`
2. Cliquez sur **Edit** (Modifier)
3. Remplacez la valeur par : `fichiers-mon-site`
4. Cliquez sur **Save** (Enregistrer)

### Étape 3 : Redémarrer l'Edge Function (optionnel)

Les Edge Functions Supabase détectent automatiquement les changements de variables d'environnement. Si nécessaire, vous pouvez forcer un redémarrage en redéployant la fonction.

## 📋 Configuration complète R2

Voici la configuration correcte pour toutes vos variables R2 :

```bash
# Nom du bucket (UNIQUEMENT le nom, pas l'URL)
R2_BUCKET_NAME=fichiers-mon-site

# Endpoint R2 (format: https://<account-id>.r2.cloudflarestorage.com)
R2_ENDPOINT=https://5996fdb721151625137983402a033b9a.r2.cloudflarestorage.com

# Clés d'accès R2 (générées dans Cloudflare)
R2_ACCESS_KEY_ID=<votre_access_key_id>
R2_SECRET_ACCESS_KEY=<votre_secret_access_key>
```

## 🔍 Comment obtenir vos informations R2

### Nom du bucket
- Allez sur : https://dash.cloudflare.com/5996fdb721151625137983402a033b9a/r2/default/buckets
- Le nom du bucket est affiché dans la liste (ex: `fichiers-mon-site`)

### Endpoint R2
- Le format est : `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
- Votre Account ID : `5996fdb721151625137983402a033b9a`
- Donc : `https://5996fdb721151625137983402a033b9a.r2.cloudflarestorage.com`

### Clés d'accès (Access Key ID et Secret)
1. Allez sur : https://dash.cloudflare.com/5996fdb721151625137983402a033b9a/r2/overview
2. Cliquez sur **Manage R2 API Tokens**
3. Si vous n'avez pas de token, cliquez sur **Create API Token**
4. Copiez :
   - **Access Key ID** → `R2_ACCESS_KEY_ID`
   - **Secret Access Key** → `R2_SECRET_ACCESS_KEY` (visible une seule fois !)

## ⚠️ IMPORTANT

- Le nom du bucket doit être **exactement** le nom affiché dans votre dashboard R2
- Ne jamais inclure l'URL complète, uniquement le nom
- Les clés d'accès doivent avoir les permissions **Read** et **Write** sur le bucket

## ✅ Vérification

Après avoir modifié la variable, testez l'upload d'un document dans votre application. Le message d'erreur devrait disparaître et l'upload devrait fonctionner.

Si l'erreur persiste, vérifiez dans la console :
```javascript
console.log('Bucket name:', Deno.env.get('R2_BUCKET_NAME'));
```

Le résultat doit afficher uniquement : `fichiers-mon-site`
