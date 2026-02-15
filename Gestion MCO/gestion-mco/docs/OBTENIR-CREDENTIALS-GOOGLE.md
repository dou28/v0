# 🔑 Guide : Obtenir les Credentials Google pour Supabase Edge Functions

## 📋 Prérequis

1. Un compte Google Cloud Platform (GCP)
2. Un projet Google Cloud (ou créer un nouveau projet)
3. Accès à la Google Cloud Console

## 🚀 Étapes pour obtenir les credentials

### Étape 1 : Créer un Service Account

1. Allez sur : https://console.cloud.google.com/
2. Sélectionnez votre projet (ou créez-en un nouveau)
3. Dans le menu de navigation, allez dans **"IAM & Admin"** → **"Service Accounts"**
4. Cliquez sur **"Create Service Account"** (Créer un compte de service)

### Étape 2 : Configurer le Service Account

1. **Nom du compte** : Donnez un nom (ex: "supabase-google-sheets")
2. **Description** : "Service account pour synchronisation Google Sheets via Supabase"
3. Cliquez sur **"Create and Continue"**

### Étape 3 : Attribuer les rôles nécessaires

1. Dans **"Grant this service account access to project"**, ajoutez ces rôles :
   - **"Editor"** (ou au minimum) :
     - `Editor` (pour créer/modifier des fichiers)
     - OU plus spécifiquement :
       - `Service Account User`
       - `Storage Admin` (si nécessaire)
2. Cliquez sur **"Continue"**
3. Cliquez sur **"Done"** (vous pouvez ignorer la section "Grant users access to this service account")

### Étape 4 : Activer les APIs nécessaires

1. Allez dans **"APIs & Services"** → **"Library"**
2. Recherchez et activez ces APIs :
   - **"Google Drive API"**
   - **"Google Sheets API"**
3. Attendez quelques secondes que l'activation soit terminée

### Étape 5 : Créer et télécharger la clé JSON

1. Retournez dans **"IAM & Admin"** → **"Service Accounts"**
2. Cliquez sur le service account que vous venez de créer
3. Allez dans l'onglet **"Keys"**
4. Cliquez sur **"Add Key"** → **"Create new key"**
5. Sélectionnez **"JSON"** comme format
6. Cliquez sur **"Create"**
7. **⚠️ IMPORTANT** : Un fichier JSON sera téléchargé automatiquement. **Gardez-le en sécurité !**

### Étape 6 : Copier le contenu JSON dans Supabase

1. Ouvrez le fichier JSON téléchargé avec un éditeur de texte (Notepad++, VS Code, etc.)
2. **Copiez TOUT le contenu** du fichier (Ctrl+A, Ctrl+C)
3. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
4. Cliquez sur **"Secrets"** ou **"Environment Variables"**
5. Cherchez `GOOGLE_DRIVE_CREDENTIALS` ou créez-le :
   - Cliquez sur **"Add new secret"**
   - Nom : `GOOGLE_DRIVE_CREDENTIALS`
   - Valeur : **Collez le contenu JSON complet** (sans guillemets supplémentaires autour)
6. Cliquez sur **"Save"**

## ⚠️ Format du secret dans Supabase

Le secret doit être le **JSON brut**, pas une chaîne stringifiée.

### ✅ CORRECT :
```
{
  "type": "service_account",
  "project_id": "votre-project-id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "votre-service-account@votre-project.iam.gserviceaccount.com",
  ...
}
```

### ❌ INCORRECT (ne pas faire) :
```
"{ \"type\": \"service_account\", ... }"  ← Guillemets supplémentaires
```

## 🔐 Permissions supplémentaires (optionnel)

Si vous voulez que le service account crée des fichiers dans un dossier spécifique de Google Drive :

1. Créez un dossier dans Google Drive
2. Partagez ce dossier avec l'email du service account (visible dans `client_email` du JSON)
3. Donnez-lui les permissions **"Editor"**

## ✅ Vérification

Après avoir ajouté le secret dans Supabase :

1. Redéployez l'Edge Function :
   ```bash
   cd "Gestion MCO/gestion-mco"
   supabase functions deploy google-sheets
   ```

2. Testez la création d'un Google Sheet depuis le Dashboard

3. Si vous voyez encore des erreurs JSON, vérifiez les logs dans Supabase :
   - https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
   - Sélectionnez la fonction `google-sheets`
   - Les nouveaux logs indiqueront précisément où se trouve l'erreur

## 📝 Structure du fichier JSON

Le fichier JSON téléchargé devrait ressembler à ceci :

```json
{
  "type": "service_account",
  "project_id": "votre-project-id-123456",
  "private_key_id": "abc123def456...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n",
  "client_email": "supabase-google-sheets@votre-project-id-123456.iam.gserviceaccount.com",
  "client_id": "123456789012345678901",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/supabase-google-sheets%40votre-project-id-123456.iam.gserviceaccount.com"
}
```

## 🆘 Dépannage

### Erreur "Invalid JSON"
- Vérifiez qu'il n'y a pas de guillemets supplémentaires autour du JSON
- Vérifiez que tous les `\n` dans `private_key` sont présents
- Utilisez un validateur JSON en ligne pour vérifier le format

### Erreur "Permission denied"
- Vérifiez que les APIs Google Drive et Google Sheets sont activées
- Vérifiez que le service account a les permissions nécessaires

### Erreur "Service account not found"
- Vérifiez que l'email du service account (`client_email`) est correct
- Vérifiez que le fichier JSON n'a pas été modifié
