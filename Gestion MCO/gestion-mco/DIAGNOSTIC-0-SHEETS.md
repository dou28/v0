# 🔍 Diagnostic : 0 Sheets Trouvés

**Date :** 28 janvier 2026  
**Problème :** La fonction `cleanup-google-sheets/list` retourne `total: 0` mais vous savez qu'il y a des Sheets dans le dossier

---

## ✅ Fonction Opérationnelle

La fonction fonctionne correctement (statut 200), mais ne trouve aucun Sheet. Cela peut avoir plusieurs causes.

---

## 🔍 Causes Possibles

### 1. Permissions Insuffisantes

**Symptôme :** `total: 0` mais vous voyez des Sheets dans Google Drive

**Vérification :**

1. **Ouvrez le dossier** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
2. **Clic droit** → **Partager**
3. **Vérifiez** que cet email est présent :
   ```
   admin-949@marchand-gestions.iam.gserviceaccount.com
   ```
4. **Si absent** :
   - Ajoutez-le avec le rôle **Éditeur** (Editor)
   - Décochez "Notifier les personnes"
   - Cliquez sur Envoyer

**Test :**
- Relancez `GET /list` après avoir ajouté les permissions
- Consultez les logs pour voir si des erreurs 403 apparaissent

---

### 2. Sheets dans un Autre Dossier

**Symptôme :** Les Sheets existent mais ne sont pas dans le dossier parent configuré

**Vérification :**

Les logs détaillés ajoutés vont maintenant :
- ✅ Faire une recherche large pour trouver tous les Sheets avec "Historique_" dans le nom
- ✅ Afficher dans quel(s) dossier(s) ils se trouvent
- ✅ Vous permettre de vérifier si l'ID du dossier parent est correct

**Action :**
1. **Relancez** `GET /list` via le Dashboard
2. **Consultez les logs** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets/logs
3. **Cherchez** : `[listSheets] Broad search found X sheets`
4. **Vérifiez** les `parents` des Sheets trouvés

---

### 3. Sheets dans la Corbeille

**Symptôme :** Les Sheets ont été supprimés mais sont encore dans la corbeille

**Vérification :**

La requête filtre avec `trashed=false`, donc les Sheets dans la corbeille ne sont pas comptés.

**Action :**
1. **Videz la corbeille Google Drive** : https://drive.google.com/drive/trash
2. **Ou restaurez** les Sheets si nécessaire

---

### 4. Nom des Sheets Différent

**Symptôme :** Les Sheets existent mais n'ont pas le format `Historique_[IMMAT]`

**Vérification :**

Les logs vont maintenant afficher tous les Sheets trouvés, même s'ils ne sont pas dans le bon dossier.

**Action :**
1. **Consultez les logs** après avoir relancé `GET /list`
2. **Vérifiez** les noms des Sheets trouvés

---

## 📊 Logs à Consulter

### Après le Redéploiement

Les nouveaux logs vont afficher :

1. **Query utilisée** :
   ```
   [listSheets] Query: '1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false
   ```

2. **Nombre de Sheets trouvés** :
   ```
   [listSheets] Found X sheets
   ```

3. **Recherche large (si aucun trouvé)** :
   ```
   [listSheets] Broad search found X sheets with 'Historique_' in name
   [listSheets] Sample sheet parents: ["1-ABC..."]
   ```

### Comment Consulter les Logs

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets/logs
2. **Relancez** `GET /list` via l'onglet "Invoke"
3. **Consultez** les nouveaux logs détaillés

---

## 🧪 Test Recommandé

### Étape 1 : Relancer la Fonction

1. **Dashboard** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
2. **Onglet "Invoke"**
3. **Route** : `GET /list`
4. **Cliquez sur "Invoke"**

### Étape 2 : Consulter les Logs

1. **Onglet "Logs"**
2. **Cherchez** les messages commençant par `[listSheets]`
3. **Analysez** :
   - Combien de Sheets sont trouvés dans le dossier parent
   - Combien de Sheets sont trouvés dans la recherche large
   - Dans quels dossiers se trouvent les Sheets

### Étape 3 : Interpréter les Résultats

#### Scénario A : Recherche Large Trouve des Sheets

**Signification :** Les Sheets existent mais ne sont pas dans le dossier parent configuré.

**Solution :**
- Vérifiez l'ID du dossier parent dans les logs
- Soit déplacez les Sheets vers le bon dossier
- Soit mettez à jour `PARENT_FOLDER_ID` dans le code

#### Scénario B : Aucun Sheet Trouvé (Même en Recherche Large)

**Signification :** Il n'y a vraiment aucun Sheet, ou les permissions sont insuffisantes.

**Solution :**
- Vérifiez les permissions du service account
- Vérifiez que des Sheets ont bien été créés
- Vérifiez qu'ils ne sont pas dans la corbeille

#### Scénario C : Erreur 403 dans les Logs

**Signification :** Le service account n'a pas les permissions.

**Solution :**
- Ajoutez le service account au dossier avec le rôle Éditeur
- Voir `VERIFICATION-PERMISSIONS-GOOGLE-DRIVE.md`

---

## 🔧 Actions Correctives

### Si Permissions Manquantes

1. **Ouvrez** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
2. **Partagez** avec : `admin-949@marchand-gestions.iam.gserviceaccount.com`
3. **Rôle** : Éditeur
4. **Relancez** `GET /list`

### Si Sheets dans un Autre Dossier

**Option 1 : Déplacer les Sheets**
- Ouvrez chaque Sheet dans Google Drive
- Déplacez-le vers le dossier `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`

**Option 2 : Mettre à Jour PARENT_FOLDER_ID**
- Identifiez le bon ID du dossier depuis les logs
- Mettez à jour `PARENT_FOLDER_ID` dans `vehicle-history-sheet/index.ts` et `cleanup-google-sheets/index.ts`

---

## 📋 Checklist de Diagnostic

- [ ] Fonction redéployée avec logs détaillés
- [ ] `GET /list` relancé via Dashboard
- [ ] Logs consultés pour voir les détails
- [ ] Permissions du service account vérifiées
- [ ] Recherche large analysée (Sheets trouvés ailleurs ?)
- [ ] ID du dossier parent vérifié

---

## 🔗 Liens Utiles

- **Dashboard Fonction** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
- **Logs** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets/logs
- **Dossier Google Drive** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
- **Guide Permissions** : `VERIFICATION-PERMISSIONS-GOOGLE-DRIVE.md`

---

## 💡 Prochaines Étapes

1. **Relancez** `GET /list` via le Dashboard
2. **Consultez les logs détaillés** pour voir exactement ce qui se passe
3. **Partagez les logs** si vous avez besoin d'aide pour interpréter les résultats

Les nouveaux logs vont vous donner toutes les informations nécessaires pour identifier le problème exact.
