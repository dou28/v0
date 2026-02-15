# 🧪 Test de la Fonction cleanup-google-sheets

**Date :** 28 janvier 2026

---

## 📋 Vérifications à Effectuer

### 1. Vérifier que la Fonction est Déployée

✅ **Fonction déployée** : `cleanup-google-sheets`

**Vérification :**
- Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
- Vérifiez que la fonction apparaît dans la liste

---

### 2. Tester via le Dashboard Supabase

#### Test 1 : Vérifier le Quota

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
2. **Onglet "Invoke"**
3. **Route :** `GET /quota`
4. **Cliquez sur "Invoke"**

**Résultat attendu :**
```json
{
  "success": true,
  "quota": {
    "limit": "16106127360",
    "usage": "15000000000",
    ...
  }
}
```

**Si erreur :**
- Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` est configuré dans les secrets
- Vérifiez les logs de la fonction

#### Test 2 : Lister les Sheets

1. **Route :** `GET /list`
2. **Cliquez sur "Invoke"**

**Résultat attendu :**
```json
{
  "success": true,
  "total": 25,
  "sheets": [...],
  "duplicates": [...]
}
```

**Si `total: 0` :**
- Vérifiez que le `PARENT_FOLDER_ID` est correct : `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
- Vérifiez que le service account a les permissions sur ce dossier
- Vérifiez qu'il y a bien des Sheets dans ce dossier

---

### 3. Vérifier les Permissions du Service Account

**Service Account :** `admin-949@marchand-gestions.iam.gserviceaccount.com`

**Étapes :**

1. **Ouvrez le dossier** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
2. **Clic droit** → **Partager**
3. **Vérifiez** que l'email suivant est présent :
   ```
   admin-949@marchand-gestions.iam.gserviceaccount.com
   ```
4. **Si absent** :
   - Ajoutez-le avec le rôle **Éditeur** (Editor)
   - Décochez "Notifier les personnes"
   - Cliquez sur Envoyer

---

### 4. Vérifier les Logs de la Fonction

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets/logs
2. **Invoquez la fonction** via l'onglet "Invoke"
3. **Consultez les logs** pour voir les erreurs éventuelles

**Logs à chercher :**
- `✅ Access token obtained`
- `✅ Sheets listed: X`
- `❌ Error: ...`

---

### 5. Test Direct via cURL

Si le Dashboard ne fonctionne pas, testez directement :

```bash
# Récupérer votre anon key depuis .env
ANON_KEY="votre-anon-key-ici"

# Test quota
curl -X GET \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/quota" \
  -H "Authorization: Bearer $ANON_KEY"

# Test list
curl -X GET \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/list" \
  -H "Authorization: Bearer $ANON_KEY"
```

---

## 🔍 Diagnostic si `total: 0`

### Cause 1 : Permissions Insuffisantes

**Symptôme :** `total: 0` mais vous savez qu'il y a des Sheets dans le dossier

**Solution :**
1. Vérifiez les permissions du service account (voir étape 3)
2. Vérifiez les logs pour des erreurs 403 (Forbidden)

### Cause 2 : Mauvais Dossier Parent

**Symptôme :** `total: 0` et aucun Sheet dans le dossier

**Solution :**
1. Vérifiez que l'ID du dossier est correct : `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
2. Vérifiez que les Sheets sont bien dans ce dossier
3. Vérifiez que les Sheets ne sont pas dans la corbeille

### Cause 3 : Credentials Google Invalides

**Symptôme :** Erreur 401 ou 403 dans les logs

**Solution :**
1. Vérifiez que `GOOGLE_DRIVE_CREDENTIALS` est correctement configuré
2. Vérifiez que le JSON est valide
3. Vérifiez que la clé privée est au bon format

---

## 📊 Exemple de Réponse Attendue

### GET /list (avec Sheets)

```json
{
  "success": true,
  "total": 25,
  "sheets": [
    {
      "id": "1ABC...XYZ",
      "name": "Historique_AB-123-CD",
      "url": "https://docs.google.com/spreadsheets/d/1ABC...XYZ",
      "created": "2026-01-15T10:30:00.000Z",
      "modified": "2026-01-28T14:20:00.000Z"
    }
  ],
  "duplicates": [
    {
      "count": 3,
      "sheetIds": ["1ABC...", "1DEF...", "1GHI..."]
    }
  ]
}
```

### GET /list (sans Sheets)

```json
{
  "success": true,
  "total": 0,
  "sheets": [],
  "duplicates": []
}
```

---

## ✅ Checklist de Vérification

- [ ] Fonction `cleanup-google-sheets` déployée
- [ ] Secret `GOOGLE_DRIVE_CREDENTIALS` configuré
- [ ] Service account a les permissions sur le dossier
- [ ] `PARENT_FOLDER_ID` est correct
- [ ] Test `/quota` fonctionne
- [ ] Test `/list` fonctionne
- [ ] Sheets trouvés (si `total > 0`)

---

## 🔗 Liens Utiles

- **Dashboard Fonctions** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
- **Fonction cleanup-google-sheets** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
- **Logs** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets/logs
- **Dossier Google Drive** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
