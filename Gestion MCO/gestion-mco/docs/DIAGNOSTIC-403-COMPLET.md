# 🔍 Diagnostic Complet - Erreur 403 PERMISSION_DENIED

## 📋 Checklist de Vérification

### 1️⃣ Vérification IAM (Google Cloud Console)

1. Allez sur : https://console.cloud.google.com/iam-admin/iam?project=marchand-gestions
2. Cherchez : `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. Vérifiez que le rôle est **"Editor"** ou **"Owner"**
4. Si le rôle est "Viewer" ou absent, ajoutez le rôle "Editor"

### 2️⃣ Partage du Dossier Google Drive (CRITIQUE)

1. Allez sur : https://drive.google.com/drive/folders/1c0Z17arP_odxWuQqHz5PPFv-MeKHQ_oK
2. Cliquez sur **"Partager"** (bouton en haut à droite)
3. Dans le champ "Ajouter des personnes ou des groupes", entrez :
   ```
   admin-949@marchand-gestions.iam.gserviceaccount.com
   ```
4. **IMPORTANT** : Sélectionnez le rôle **"Éditeur"** (Editor) - **PAS "Lecteur"** !
5. **Décochez** "Notifier les personnes"
6. Cliquez sur **"Partager"**
7. **⚠️ ATTENDEZ 30-60 secondes** après le partage pour que les permissions se propagent

### 3️⃣ Vérification des APIs Activées

1. Allez sur : https://console.cloud.google.com/apis/library?project=marchand-gestions
2. Vérifiez que ces APIs sont **activées** (statut "Enabled") :
   - ✅ **Google Sheets API**
   - ✅ **Google Drive API**
3. Si une API n'est pas activée, cliquez dessus puis sur "Enable"

### 4️⃣ Vérification des Credentials dans Supabase

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/settings/functions
2. Section **"Secrets"** → Cherchez **GOOGLE_DRIVE_CREDENTIALS**
3. Vérifiez que :
   - Le JSON est valide (pas d'erreur de syntaxe)
   - Le champ `client_email` correspond à : `admin-949@marchand-gestions.iam.gserviceaccount.com`
   - Le champ `private_key` est présent et commence par `-----BEGIN PRIVATE KEY-----`

### 5️⃣ Vérification des Logs Supabase

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
2. Sélectionnez **"google-sheets"** dans le filtre
3. Regardez les logs récents pour voir :
   - ✅ Si le test Drive API passe (`✅ Drive API accessible`)
   - ✅ Si le test d'accès au dossier passe (`✅ Dossier accessible`)
   - ❌ Où exactement l'erreur 403 se produit

## 🔧 Solutions selon le Point de Blocage

### Si le test Drive API échoue (403)
→ Le Service Account n'a pas les permissions IAM de base
→ **Solution** : Vérifiez l'étape 1 (IAM)

### Si le test d'accès au dossier échoue (403 ou 404)
→ Le dossier n'est pas partagé avec le Service Account
→ **Solution** : Vérifiez l'étape 2 (Partage du dossier)

### Si la création dans le dossier échoue (403)
→ Le Service Account n'a pas les permissions pour créer dans ce dossier
→ **Solution** : 
  1. Vérifiez que le dossier est partagé avec le rôle "Éditeur" (pas "Lecteur")
  2. Attendez 30-60 secondes après le partage
  3. Réessayez

### Si la création dans le Drive racine échoue aussi (403)
→ Le Service Account n'a même pas les permissions de base pour créer des fichiers
→ **Solution** : 
  1. Vérifiez l'étape 1 (IAM) - le rôle doit être "Editor" ou "Owner"
  2. Vérifiez l'étape 3 (APIs) - Google Drive API doit être activée
  3. Vérifiez l'étape 4 (Credentials) - les credentials doivent être valides

## 💡 Notes Importantes

- **Même avec le rôle "Owner" dans IAM**, le Service Account **DOIT** avoir accès explicite au dossier Google Drive
- Le dossier **DOIT** être partagé avec le Service Account avec le rôle **"Éditeur"** (Editor), pas "Lecteur" (Viewer)
- Après le partage, **attendez 30-60 secondes** avant de réessayer (propagation des permissions)
- Les permissions Google Drive peuvent prendre jusqu'à **5 minutes** pour se propager complètement

## 🆘 Si le Problème Persiste

1. Vérifiez que vous utilisez le **bon compte Google** (celui qui possède le dossier)
2. Vérifiez que le **projet Google Cloud** est le bon (`marchand-gestions`)
3. Vérifiez que le **Service Account** est bien dans le bon projet
4. Consultez les logs Supabase pour voir les erreurs détaillées
5. Essayez de créer un fichier manuellement dans le dossier avec le Service Account pour tester les permissions
