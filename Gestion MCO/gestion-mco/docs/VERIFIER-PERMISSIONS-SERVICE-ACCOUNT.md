# 🔐 Vérifier les Permissions du Service Account

## ❌ Problème : Erreur 403 PERMISSION_DENIED

Même si les APIs Google Sheets et Google Drive sont activées, l'erreur `403 PERMISSION_DENIED` indique que le **Service Account n'a pas les permissions IAM nécessaires**.

## ✅ Solution : Vérifier et attribuer les rôles IAM

### Étape 1 : Vérifier les rôles IAM du Service Account

1. Allez sur : https://console.cloud.google.com/iam-admin/iam?project=marchand-gestions
2. Recherchez le Service Account : `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. Vérifiez la colonne **"Rôles"** :
   - Le Service Account doit avoir au minimum le rôle **"Editor"** ou **"Owner"**
   - Si aucun rôle n'est affiché, c'est le problème !

### Étape 2 : Attribuer le rôle Editor au Service Account

1. Sur la page IAM, cliquez sur l'icône **✏️ (Modifier)** à droite du Service Account `admin-949`
2. Cliquez sur **"+ Ajouter un autre rôle"**
3. Sélectionnez le rôle **"Editor"** (ou "Owner" si vous voulez toutes les permissions)
4. Cliquez sur **"Enregistrer"**

### Étape 3 : Vérifier les permissions du dossier Google Drive

Si vous créez les Sheets dans un dossier spécifique (`1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK`), assurez-vous que :

1. Allez sur Google Drive : https://drive.google.com/drive/folders/1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK
2. Cliquez sur le dossier avec le bouton droit → **"Partager"**
3. Ajoutez l'email du Service Account : `admin-949@marchand-gestions.iam.gserviceaccount.com`
4. Donnez-lui le rôle **"Éditeur"** (Editor)
5. Cliquez sur **"Envoyer"**

### Étape 4 : Vérifier les credentials dans Supabase

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
2. Cliquez sur **"Secrets"**
3. Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` contient bien :
   - `client_email`: `admin-949@marchand-gestions.iam.gserviceaccount.com`
   - `private_key`: La clé privée complète (avec `\n`)
   - `project_id`: `marchand-gestions`

## 🔍 Diagnostic : Vérifier les logs

Après avoir attribué les rôles, testez à nouveau et vérifiez les logs dans Supabase :

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
2. Sélectionnez la fonction `google-sheets`
3. Regardez les logs récents :
   - Si vous voyez `✅ Token d'accès obtenu`, le JWT fonctionne
   - Si vous voyez toujours `403 PERMISSION_DENIED`, le problème est les permissions IAM

## 📋 Checklist de vérification

- [ ] APIs Google Sheets et Google Drive activées ✅ (déjà fait)
- [ ] Service Account `admin-949` a le rôle **Editor** ou **Owner** dans IAM
- [ ] Service Account a accès au dossier Google Drive (si dossier spécifique)
- [ ] Credentials JSON corrects dans Supabase Secrets
- [ ] Edge Function redéployée après modifications

## 🆘 Si le problème persiste

1. **Créer un nouveau Service Account** avec les permissions complètes :
   - IAM & Admin → Service Accounts → Créer un compte de service
   - Nom : `sheets-admin`
   - Rôle : **Editor**
   - Télécharger le JSON
   - Remplacer `GOOGLE_DRIVE_CREDENTIALS` dans Supabase

2. **Vérifier les quotas** :
   - APIs & Services → Quotas
   - Vérifiez qu'il n'y a pas de limites atteintes

3. **Tester avec un dossier différent** :
   - Créez un nouveau dossier dans Google Drive
   - Partagez-le avec le Service Account
   - Modifiez `DEFAULT_DRIVE_FOLDER_ID` dans le code
