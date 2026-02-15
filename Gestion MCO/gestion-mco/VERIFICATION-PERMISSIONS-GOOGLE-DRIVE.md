# ✅ Vérification des Permissions Google Drive

**Date :** 28 janvier 2026  
**Dossier cible :** https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32

---

## 📋 Vérifications à Effectuer

### 1. Vérifier que le Service Account a Accès au Dossier

Le service account utilisé est : `admin-949@marchand-gestions.iam.gserviceaccount.com`

**Étapes :**

1. **Ouvrez le dossier** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
2. **Clic droit sur le dossier** → **Partager** (ou **Share**)
3. **Vérifiez** que l'email suivant est dans la liste :
   ```
   admin-949@marchand-gestions.iam.gserviceaccount.com
   ```
4. **Si l'email n'est pas présent** :
   - Cliquez sur **"Ajouter des personnes et des groupes"** (ou **"Add people and groups"**)
   - Entrez : `admin-949@marchand-gestions.iam.gserviceaccount.com`
   - Sélectionnez le rôle : **Éditeur** (ou **Editor**)
   - Cliquez sur **Envoyer** (ou **Send**)

### 2. Vérifier les Permissions du Service Account

Le service account doit avoir les permissions suivantes :
- ✅ **Éditeur** (Editor) : Pour créer et modifier les Sheets
- ✅ **Créateur de contenu** (Content creator) : Minimum requis

**Permissions insuffisantes :**
- ❌ **Lecteur** (Viewer) : Ne peut pas créer de fichiers
- ❌ **Commentateur** (Commenter) : Ne peut pas créer de fichiers

### 3. Vérifier l'ID du Dossier dans le Code

L'ID du dossier est correctement configuré dans le code :
```typescript
const PARENT_FOLDER_ID = "1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32";
```

**Fichier :** `supabase/functions/vehicle-history-sheet/index.ts` (ligne 15)

---

## 🔧 Configuration des Permissions

### Si le Service Account n'a pas Accès

1. **Ouvrez Google Drive** : https://drive.google.com
2. **Naviguez vers le dossier** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
3. **Clic droit** → **Partager** (ou **Share**)
4. **Ajoutez le service account** :
   - Email : `admin-949@marchand-gestions.iam.gserviceaccount.com`
   - Rôle : **Éditeur** (Editor)
5. **Décochez** "Notifier les personnes" (optionnel, pour éviter les emails)
6. **Cliquez sur Envoyer**

### Vérification via Google Cloud Console

1. **Allez sur** : https://console.cloud.google.com/iam-admin/serviceaccounts
2. **Sélectionnez le projet** : `marchand-gestions`
3. **Trouvez le service account** : `admin-949@marchand-gestions.iam.gserviceaccount.com`
4. **Vérifiez les permissions** IAM si nécessaire

---

## 🧪 Test des Permissions

### Test 1 : Vérifier l'Accès au Dossier

```bash
# Via l'API Google Drive (nécessite un access token)
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  "https://www.googleapis.com/drive/v3/files/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32?fields=id,name,permissions"
```

**Résultat attendu :** Le dossier doit être accessible et le service account doit apparaître dans les permissions.

### Test 2 : Créer une Intervention

1. **Créez une intervention** dans l'application
2. **Vérifiez les logs** Supabase pour voir si le Sheet est créé
3. **Vérifiez dans Google Drive** que le Sheet apparaît dans le dossier

---

## ⚠️ Problèmes Courants

### Problème 1 : "Permission denied" ou "403 Forbidden"

**Cause :** Le service account n'a pas les permissions sur le dossier.

**Solution :** Suivez les étapes de "Configuration des Permissions" ci-dessus.

### Problème 2 : "File not found" ou "404 Not Found"

**Cause :** L'ID du dossier est incorrect ou le dossier n'existe plus.

**Solution :** 
- Vérifiez que l'ID `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32` est correct
- Vérifiez que le dossier existe toujours dans Google Drive

### Problème 3 : "Storage quota exceeded"

**Cause :** Le quota de stockage Google Drive est dépassé.

**Solution :** Voir `SOLUTION-QUOTA-GOOGLE-DRIVE.md`

---

## 📊 Vérification Post-Configuration

Après avoir configuré les permissions :

1. ✅ Le service account apparaît dans les partages du dossier
2. ✅ Le rôle est "Éditeur" (Editor)
3. ✅ Les Sheets peuvent être créés dans ce dossier
4. ✅ Les logs Supabase ne montrent plus d'erreurs 403

---

## 🔗 Liens Utiles

- **Dossier Google Drive** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
- **Service Accounts** : https://console.cloud.google.com/iam-admin/serviceaccounts
- **Google Drive API** : https://console.cloud.google.com/apis/library/drive.googleapis.com

---

## ✅ Checklist

- [ ] Le service account `admin-949@marchand-gestions.iam.gserviceaccount.com` est ajouté au dossier
- [ ] Le rôle est "Éditeur" (Editor)
- [ ] L'ID du dossier dans le code est correct : `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
- [ ] Test de création d'intervention réussi
- [ ] Le Sheet apparaît dans le dossier Google Drive
