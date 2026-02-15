# 🔍 DIAGNOSTIC COMPLET - ERREUR 403 PERMISSION_DENIED

## 📊 ÉTAPE 1 : CONSULTER LES LOGS SUPABASE

Les logs détaillés de l'Edge Function ne sont **pas visibles** dans la console du navigateur. Ils sont uniquement dans le Dashboard Supabase.

### Accéder aux logs :
1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/logs/edge-functions
2. Sélectionnez la fonction `google-sheets`
3. Filtrez par "Error" ou "Log"
4. Cherchez les messages suivants dans l'ordre :

### ✅ Logs attendus (si tout fonctionne) :
```
✅ Credentials chargés pour: admin-949@marchand-gestions.iam.gserviceaccount.com
📋 Project ID: marchand-gestions
🔑 Private key length: XXX chars
🔑 Génération JWT pour scopes: https://www.googleapis.com/auth/drive, https://www.googleapis.com/auth/spreadsheets
📧 Service Account: admin-949@marchand-gestions.iam.gserviceaccount.com
🔑 Nettoyage clé privée: XXX → XXX chars
✅ Clé privée décodée: XXX bytes
✅ Clé privée importée avec succès
🔐 JWT créé: eyJ... (longueur totale: XXX)
✅ JWT généré (longueur: XXX)
🔑 Access Token obtenu: ya29... (longueur: XXX)
✅ Token d'accès obtenu (type: Bearer)
🧪 Test: Vérification de l'accès aux APIs...
📁 Test Drive API: 200 OK
✅ Drive API accessible. User: admin-949@marchand-gestions.iam.gserviceaccount.com
📝 Tentative de création du spreadsheet...
```

### ❌ Logs d'erreur possibles :

#### Erreur 1 : Credentials invalides
```
❌ Erreur parsing credentials. First 100 chars: ...
❌ Format de clé privée invalide. Doit contenir "BEGIN PRIVATE KEY" et "END PRIVATE KEY"
```

**Solution** : Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` dans Supabase Secrets contient un JSON valide avec `private_key` au format PEM.

#### Erreur 2 : JWT invalide
```
❌ Erreur OAuth2: 400 - invalid_grant
JWT invalide ou expiré. Vérifiez que les credentials dans Supabase Secrets sont corrects
```

**Solution** : Vérifiez que la clé privée est correctement formatée (avec `\n` échappés dans le JSON).

#### Erreur 3 : Drive API inaccessible
```
❌ Drive API test failed: 403 - ...
L'API Google Drive n'est pas accessible (403)
```

**Solution** : Vérifiez les permissions IAM (voir Étape 2).

#### Erreur 4 : Sheets API inaccessible
```
❌ Erreur création spreadsheet: 403
The caller does not have permission
```

**Solution** : Vérifiez les permissions IAM et le partage du dossier Drive (voir Étape 2 et 3).

---

## 📋 ÉTAPE 2 : VÉRIFIER LES PERMISSIONS IAM

### A. Vérifier le rôle IAM du Service Account

1. Allez sur : https://console.cloud.google.com/iam-admin/iam?project=marchand-gestions
2. Cherchez : `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. Vérifiez que le rôle est **"Owner"** ou **"Editor"**

### B. Si le rôle est correct mais l'erreur persiste

Le problème peut venir du fait que le Service Account n'a pas les permissions nécessaires pour créer des fichiers dans un dossier spécifique de Google Drive.

---

## 📁 ÉTAPE 3 : PARTAGER LE DOSSIER GOOGLE DRIVE AVEC LE SERVICE ACCOUNT

**CRITIQUE** : Même avec le rôle "Owner" dans IAM, le Service Account doit avoir accès explicite au dossier Google Drive.

### Procédure :

1. Allez sur : https://drive.google.com/drive/folders/1c0Z17arP_odxWuQqHz5PPFv-MeKHQ_oK
2. Cliquez sur le bouton **"Partager"** (en haut à droite)
3. Dans le champ "Ajouter des personnes ou des groupes", entrez :
   ```
   admin-949@marchand-gestions.iam.gserviceaccount.com
   ```
4. Sélectionnez le rôle : **"Éditeur"** (Editor)
5. **Décochez** "Notifier les personnes" (pour éviter un email)
6. Cliquez sur **"Partager"**

### Vérification :

Après le partage, attendez 10-15 secondes, puis testez à nouveau la création du Sheet.

---

## 🔧 ÉTAPE 4 : VÉRIFIER LE FORMAT DES CREDENTIALS DANS SUPABASE

### A. Accéder aux Secrets Supabase

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/settings/functions
2. Section **"Secrets"**
3. Cherchez : `GOOGLE_DRIVE_CREDENTIALS`

### B. Vérifier le format

Le secret doit contenir un JSON valide avec cette structure :

```json
{
  "type": "service_account",
  "project_id": "marchand-gestions",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDk+nnkW7oDtR82\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "admin-949@marchand-gestions.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "...",
  "universe_domain": "googleapis.com"
}
```

### C. Points critiques :

1. **`private_key`** : Doit contenir `\n` (sauts de ligne échappés) entre chaque ligne de la clé PEM
2. **`client_email`** : Doit correspondre exactement à `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. **Format JSON** : Doit être un JSON valide (pas de virgules en trop, guillemets corrects)

### D. Si le format est incorrect :

1. Téléchargez le fichier JSON depuis Google Cloud Console :
   - https://console.cloud.google.com/iam-admin/serviceaccounts?project=marchand-gestions
   - Cliquez sur le Service Account `admin-949`
   - Onglet **"Keys"** → **"Add Key"** → **"Create new key"** → **"JSON"**
2. Copiez le contenu complet du fichier JSON
3. Collez-le dans le secret `GOOGLE_DRIVE_CREDENTIALS` dans Supabase
4. **Redéployez** l'Edge Function :
   ```bash
   cd "Gestion MCO/gestion-mco"
   supabase functions deploy google-sheets
   ```

---

## 🎯 ÉTAPE 5 : TEST FINAL

Après avoir :
- ✅ Vérifié les logs Supabase
- ✅ Vérifié les permissions IAM (Owner/Editor)
- ✅ Partagé le dossier Google Drive avec le Service Account
- ✅ Vérifié le format des credentials

Testez à nouveau la création du Sheet. Si l'erreur persiste, **copiez les logs Supabase complets** (pas seulement les erreurs, mais aussi les logs de diagnostic) et partagez-les.

---

## 📝 CHECKLIST RAPIDE

- [ ] APIs activées (Sheets + Drive) : https://console.cloud.google.com/apis/library?project=marchand-gestions
- [ ] Service Account a le rôle "Owner" dans IAM : https://console.cloud.google.com/iam-admin/iam?project=marchand-gestions
- [ ] Dossier Drive partagé avec `admin-949@marchand-gestions.iam.gserviceaccount.com` en "Éditeur" : https://drive.google.com/drive/folders/1c0Z17arP_odxWuQqHz5PPFv-MeKHQ_oK
- [ ] Credentials JSON valides dans Supabase Secrets
- [ ] Edge Function redéployée après modification des credentials
- [ ] Logs Supabase consultés pour diagnostic détaillé

---

## 💡 NOTE IMPORTANTE

Les logs de la console du navigateur ne montrent **pas** les logs détaillés de l'Edge Function. Pour voir les logs de diagnostic (JWT généré, token obtenu, tests d'API), vous **devez** consulter les logs Supabase directement.
