# 🔧 Résolution de l'erreur 403 PERMISSION_DENIED pour Google Sheets

## ❌ Erreur rencontrée

```
{
  "error": {
    "code": 403,
    "message": "The caller does not have permission",
    "status": "PERMISSION_DENIED"
  }
}
```

## 🔍 Causes possibles

1. **API Google Sheets non activée** dans le projet Google Cloud
2. **Scope insuffisant** - Le scope `drive.file` peut être trop restrictif
3. **Permissions du Service Account** insuffisantes
4. **Projet Google Cloud incorrect** ou Service Account non configuré

## ✅ Solutions étape par étape

### Étape 1 : Vérifier l'activation des APIs

1. Allez sur https://console.cloud.google.com/
2. Sélectionnez votre projet **marchand-gestions**
3. Menu → **APIs & Services** → **Library**
4. Vérifiez que ces APIs sont **ACTIVÉES** :
   - ✅ **Google Sheets API**
   - ✅ **Google Drive API**
5. Si elles ne sont pas activées, cliquez sur **Enable**

### Étape 2 : Vérifier le Service Account

1. Allez dans **IAM & Admin** → **Service Accounts**
2. Trouvez votre Service Account : `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. Cliquez dessus pour voir les détails
4. Vérifiez l'onglet **Permissions** :
   - Le Service Account doit avoir au minimum le rôle **Editor** ou **Owner**
   - OU les rôles spécifiques :
     - `Service Account User`
     - `Storage Admin`

### Étape 3 : Vérifier les credentials dans Supabase

1. Allez sur https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
2. Cliquez sur **Secrets** ou **Environment Variables**
3. Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` contient bien :
   - `client_email` : `admin-949@marchand-gestions.iam.gserviceaccount.com`
   - `private_key` : La clé privée complète (avec `\n`)
   - `project_id` : `marchand-gestions`

### Étape 4 : Vérifier le format du JSON

Le secret doit être du **JSON brut**, pas une chaîne stringifiée :

#### ✅ CORRECT :
```json
{
  "type": "service_account",
  "project_id": "marchand-gestions",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "admin-949@marchand-gestions.iam.gserviceaccount.com",
  ...
}
```

#### ❌ INCORRECT :
```
"{ \"type\": \"service_account\", ... }"  ← Guillemets supplémentaires
```

### Étape 5 : Redéployer l'Edge Function

Après avoir vérifié les configurations :

```bash
cd "Gestion MCO/gestion-mco"
supabase functions deploy google-sheets
```

### Étape 6 : Vérifier les logs

1. Allez sur https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
2. Sélectionnez la fonction `google-sheets`
3. Regardez les logs récents pour voir :
   - Si le JWT est généré correctement
   - Si le token d'accès est obtenu
   - L'erreur exacte de l'API Google

## 🔐 Solution alternative : Utiliser le scope complet

Si le problème persiste, la fonction utilise maintenant le scope `https://www.googleapis.com/auth/drive` au lieu de `drive.file`, ce qui donne plus de permissions.

## 📋 Checklist de vérification

- [ ] API Google Sheets activée dans Google Cloud Console
- [ ] API Google Drive activée dans Google Cloud Console
- [ ] Service Account a le rôle Editor ou Owner
- [ ] Credentials JSON correctement formaté dans Supabase Secrets
- [ ] `client_email` correspond au Service Account
- [ ] Edge Function redéployée après modifications
- [ ] Logs vérifiés pour voir l'erreur exacte

## 🆘 Si le problème persiste

1. **Vérifiez les logs détaillés** dans Supabase Dashboard
2. **Testez avec un nouveau Service Account** :
   - Créez un nouveau Service Account dans Google Cloud
   - Activez les APIs
   - Téléchargez le JSON
   - Remplacez `GOOGLE_DRIVE_CREDENTIALS` dans Supabase
3. **Vérifiez que le projet Google Cloud est correct** :
   - Le `project_id` dans les credentials doit correspondre au projet actif
4. **Contactez le support** si aucune solution ne fonctionne

## 📚 Ressources

- [Google Sheets API Documentation](https://developers.google.com/sheets/api)
- [Google Drive API Documentation](https://developers.google.com/drive/api)
- [Service Accounts Guide](https://cloud.google.com/iam/docs/service-accounts)
