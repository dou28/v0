# Créer GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET

Ces identifiants servent à la **connexion Google Drive** dans « Mon compte » et à l’**upload des factures** (OAuth utilisateur). Ils se créent dans la **Google Cloud Console**, dans le même projet que votre compte de service (GOOGLE_DRIVE_CREDENTIALS).

---

## 1. Ouvrir la Google Cloud Console

1. Allez sur [console.cloud.google.com](https://console.cloud.google.com).
2. Sélectionnez le **même projet** que celui où vous avez créé le compte de service (Drive).

---

## 2. Écran de consentement OAuth (si pas déjà fait)

1. Menu **APIs & Services** → **OAuth consent screen**.
2. Type d’application : **Externe** (pour tester avec votre compte).
3. Remplissez au minimum : **Nom de l’application**, **E-mail d’assistance**, **E-mail du développeur**.
4. Dans **Utilisateurs de test**, ajoutez l’adresse Gmail que vous utilisez dans l’app (sinon « Connexion avec Google » sera refusé).
5. Enregistrez.

---

## 3. Créer les identifiants OAuth

1. Menu **APIs & Services** → **Credentials**.
2. **+ Create Credentials** → **OAuth client ID**.
3. **Application type** : **Web application**.
4. **Name** : par ex. `Gestion flotte – Drive`.
5. **Authorized redirect URIs** : ajoutez les URLs où tourne votre app, par ex. :
   - `http://localhost:5173` (dev local)
   - `http://localhost:3000` (si vous utilisez ce port)
   - L’URL de production (ex. `https://votre-app.vercel.app`)
6. Cliquez sur **Create**.
7. Une fenêtre affiche **Client ID** et **Client Secret** : copiez-les (le secret ne s’affiche qu’une fois).

---

## 4. Les ajouter dans Supabase

1. Ouvrez [app.supabase.com](https://app.supabase.com) → votre projet.
2. **Project Settings** (icône engrenage) → **Edge Functions**.
3. Section **Secrets** (ou **Function Secrets**).
4. Ajoutez deux secrets :
   - **Name** : `GOOGLE_CLIENT_ID`  
     **Value** : le Client ID copié (ex. `xxxxx.apps.googleusercontent.com`).
   - **Name** : `GOOGLE_CLIENT_SECRET`  
     **Value** : le Client Secret copié.
5. Enregistrez.

---

## 5. (Optionnel) Côté frontend (.env)

Pour que l’app utilise le même Client ID à l’ouverture de la popup Google :

Dans la racine du projet (ex. `gestion-mco`), créez ou éditez `.env` :

```env
VITE_GOOGLE_CLIENT_ID=votre-client-id.apps.googleusercontent.com
```

Remplacez par le **même** Client ID que dans Supabase. Puis redémarrez le serveur de dev (`npm run dev`).

---

## Résumé

| Où        | Variable               | Valeur                                      |
|----------|------------------------|---------------------------------------------|
| Supabase | `GOOGLE_CLIENT_ID`     | Client ID (Google Cloud)                     |
| Supabase | `GOOGLE_CLIENT_SECRET` | Client Secret (Google Cloud)                |
| .env     | `VITE_GOOGLE_CLIENT_ID`| Même Client ID (optionnel, un défaut existe)|

Après ça, **Mon compte → Connecter Google Drive** et l’upload des factures pourront utiliser votre compte Google (sans quota du compte de service).
