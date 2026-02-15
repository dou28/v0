# 🔧 Correction de l'erreur "redirect_uri_mismatch" - Google Drive

## ❌ Erreur rencontrée

```
Erreur 400 : redirect_uri_mismatch
Accès bloqué : la demande de cette appli n'est pas valide
```

## 🔍 Cause du problème

L'URI de redirection utilisé par l'application ne correspond pas à ceux configurés dans votre projet Google Cloud Console.

## ✅ Solution : Configurer les Redirect URIs

### Étape 1 : Accéder à Google Cloud Console

1. Allez sur https://console.cloud.google.com/
2. Sélectionnez votre projet (ex: `marchand-gestions`)
3. Menu → **APIs & Services** → **Credentials**

### Étape 2 : Modifier votre OAuth 2.0 Client ID

1. Dans la liste des credentials, trouvez votre **OAuth 2.0 Client ID**
   - Nom probable : "Gestion D'entreprises" ou "Web client"
   - Type : **Web application**
2. Cliquez sur l'icône **✏️ Edit** (modifier)

### Étape 3 : Ajouter les Authorized redirect URIs

Dans la section **Authorized redirect URIs**, ajoutez **TOUTES** ces URLs (⚠️ **IMPORTANT** : Ajoutez les versions **AVEC** et **SANS** le slash final `/`) :

#### Pour le développement local :
```
http://localhost:5173
http://localhost:5173/
http://localhost
http://localhost/
```

#### Pour la production (Vercel) :
```
https://gestion-marchand-co-final.vercel.app
https://gestion-marchand-co-final.vercel.app/
```

**⚠️ Remplacez par votre vrai nom de domaine Vercel si différent !**

#### Pour Electron (si vous utilisez l'app desktop) :
```
http://localhost
http://localhost/
```

**🔴 PROBLÈME COURANT** : Si vous avez seulement `http://localhost:5173` sans le `/`, Google peut rediriger vers `http://localhost:5173/` (avec slash) et cela causera l'erreur `redirect_uri_mismatch`. **Ajoutez TOUJOURS les deux versions !**

### Étape 4 : Vérifier les Authorized JavaScript origins

Dans la section **Authorized JavaScript origins**, ajoutez :

#### Pour le développement :
```
http://localhost:5173
http://localhost
```

#### Pour la production :
```
https://votre-app.vercel.app
```

### Étape 5 : Sauvegarder

1. Cliquez sur **Save** (Enregistrer)
2. ⏱️ **Attendez 5-10 minutes** pour que les changements se propagent

## 🔍 Comment trouver votre URL Vercel

1. Allez sur https://vercel.com/dashboard
2. Sélectionnez votre projet
3. L'URL est affichée en haut (ex: `https://gestion-mco.vercel.app`)

## 🧪 Tester la connexion

1. Retournez dans votre application
2. Allez dans **Mon Compte** → **Google Drive**
3. Cliquez sur **Se connecter avec Google**
4. La connexion devrait maintenant fonctionner !

## ⚠️ Notes importantes

### Pourquoi plusieurs URLs ?

- `http://localhost:5173` : Développement avec Vite
- `https://votre-app.vercel.app` : Production sur Vercel
- `http://localhost` : Electron (app desktop)

### Erreur persiste après 10 minutes ?

1. **Videz le cache du navigateur** :
   - Chrome/Edge : `Ctrl + Shift + Delete`
   - Cochez "Cookies et autres données de sites"
   - Cliquez sur "Effacer les données"

2. **Vérifiez que vous avez bien sauvegardé** dans Google Cloud Console

3. **Vérifiez l'URL exacte** dans la barre d'adresse de votre navigateur au moment de l'erreur

4. **Vérifiez le Client ID** dans votre `.env` :
   ```env
   VITE_GOOGLE_CLIENT_ID=votre-client-id.apps.googleusercontent.com
   ```

## 📝 Exemple de configuration complète

Voici un exemple de ce que vous devriez voir dans Google Cloud Console :

**Authorized JavaScript origins :**
```
http://localhost:5173
http://localhost
https://gestion-mco.vercel.app
```

**Authorized redirect URIs :**
```
http://localhost:5173
http://localhost:5173/
http://localhost
http://localhost/
https://gestion-marchand-co-final.vercel.app
https://gestion-marchand-co-final.vercel.app/
```

**⚠️ Note importante** : D'après votre configuration actuelle, il semble que vous ayez seulement les versions **SANS** slash. Ajoutez les versions **AVEC** slash (`/`) pour éviter l'erreur `redirect_uri_mismatch`.

## 🆘 Si le problème persiste

1. **Vérifiez les logs de la console** (F12) pour voir l'URL exacte utilisée
2. **Copiez l'URL complète** de l'erreur depuis la barre d'adresse
3. **Ajoutez cette URL exacte** dans les Authorized redirect URIs

L'URL devrait ressembler à :
```
https://accounts.google.com/signin/oauth/error?authError=...
```

Mais le redirect URI réel utilisé est généralement visible dans les paramètres de l'URL ou dans les logs de la console.
