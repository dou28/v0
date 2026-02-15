# 🔍 Debug Erreur 500 - vehicle-history-sheet

**Date :** 28 janvier 2026  
**Problème :** La fonction Edge `vehicle-history-sheet` retourne une erreur 500 (Internal Server Error)

---

## 📊 Vérifier les Logs Supabase

### Étape 1 : Accéder aux Logs

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
2. **Cliquez sur** `vehicle-history-sheet`
3. **Onglet "Logs"** → Vous verrez les logs détaillés de chaque appel

### Étape 2 : Identifier l'Erreur

Les logs sont maintenant très détaillés. Cherchez les messages suivants :

#### ✅ Si vous voyez :
```
🚀 [vehicle-history-sheet] Request received: POST ...
📍 [vehicle-history-sheet] Path: /create-or-update
📝 [vehicle-history-sheet] Processing create-or-update request
📦 [vehicle-history-sheet] Body received: { vehicleId: ..., immatriculation: ..., hasIntervention: true }
🔐 [vehicle-history-sheet] Checking Google credentials...
```

**→ La requête arrive bien à la fonction**

#### ❌ Si vous voyez :
```
❌ [vehicle-history-sheet] GOOGLE_DRIVE_CREDENTIALS not configured
```

**Solution :** Configurez le secret `GOOGLE_DRIVE_CREDENTIALS` dans Supabase

#### ❌ Si vous voyez :
```
❌ [vehicle-history-sheet] Error getting Google access token: ...
```

**Causes possibles :**
- Credentials Google invalides
- Clé privée mal formatée
- Service account désactivé

**Solution :** Vérifiez les credentials Google Drive

#### ❌ Si vous voyez :
```
❌ [vehicle-history-sheet] Error getting/creating sheet: ...
```

**Causes possibles :**
- Le dossier parent (`PARENT_FOLDER_ID`) n'existe pas
- Le service account n'a pas les permissions sur le dossier
- Erreur API Google Drive

**Solution :** Vérifiez les permissions Google Drive

#### ❌ Si vous voyez :
```
❌ [vehicle-history-sheet] Error adding intervention row: ...
```

**Cause :** Erreur lors de l'ajout de la ligne dans le Sheet

**Solution :** Vérifiez le format des données de l'intervention

---

## 🔧 Solutions par Scénario

### Scénario 1 : Credentials Google Non Configurés

**Symptôme :** `GOOGLE_DRIVE_CREDENTIALS not configured`

**Solution :**

1. **Récupérez les credentials Google Service Account** :
   - Allez sur : https://console.cloud.google.com/iam-admin/serviceaccounts
   - Sélectionnez votre service account
   - Créez une clé JSON et téléchargez-la

2. **Configurez le secret dans Supabase** :
   ```bash
   cd "Gestion MCO/gestion-mco"
   
   # Lire le fichier JSON (une seule ligne, sans retours à la ligne)
   $credentials = Get-Content "chemin/vers/votre-service-account.json" -Raw
   $credentialsOneLine = $credentials -replace '\r?\n', ''
   
   # Configurer le secret
   $env:SUPABASE_ACCESS_TOKEN = "sbp_f0cca18ec8f57ca57cca04287841ce753f42b6f9"
   supabase secrets set GOOGLE_DRIVE_CREDENTIALS="$credentialsOneLine"
   ```

3. **Redéployez la fonction** (optionnel, mais recommandé) :
   ```bash
   supabase functions deploy vehicle-history-sheet
   ```

### Scénario 2 : Erreur d'Authentification Google

**Symptôme :** `Error getting Google access token`

**Vérifications :**

1. **Format du JSON** : Le secret doit être un JSON valide
2. **Champs requis** : `client_email` et `private_key` doivent être présents
3. **Format de la clé privée** : Doit être au format PEM avec `\n` échappés

**Test des credentials :**
```bash
# Dans Supabase Dashboard → Edge Functions → vehicle-history-sheet → Logs
# Créez une intervention et regardez les logs détaillés
```

### Scénario 3 : Erreur de Permissions Google Drive

**Symptôme :** `Error getting/creating sheet` ou `403 Forbidden`

**Solution :**

1. **Vérifiez le PARENT_FOLDER_ID** :
   - Le dossier doit exister dans Google Drive
   - Le service account doit avoir les permissions "Éditeur" sur ce dossier

2. **Partagez le dossier avec le service account** :
   - Ouvrez Google Drive
   - Clic droit sur le dossier → **Partager**
   - Ajoutez l'email du service account (ex: `admin-949@marchand-gestions.iam.gserviceaccount.com`)
   - Donnez-lui les droits **Éditeur**

3. **Vérifiez l'ID du dossier** :
   - L'ID est dans l'URL : `https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
   - Vérifiez que c'est le bon ID dans `vehicle-history-sheet/index.ts` ligne 15

### Scénario 4 : Erreur lors de l'Ajout de Ligne

**Symptôme :** `Error adding intervention row`

**Vérifications :**

1. **Format de la date** : Doit être une date valide
2. **Format du coût** : Doit être un nombre
3. **Format du kilométrage** : Doit être un nombre ou undefined

---

## 🧪 Test Manuel de la Fonction

### Via Supabase Dashboard

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/vehicle-history-sheet
2. **Onglet "Invoke"**
3. **Testez avec ce payload** :
   ```json
   {
     "vehicleId": "votre-vehicle-id",
     "immatriculation": "AB-123-CD",
     "intervention": {
       "date": "2026-01-28",
       "type": "vidange",
       "lieu": "Garage Test",
       "kilometrage": 50000,
       "cout": 120,
       "description": "Test"
     }
   }
   ```

### Via cURL (depuis le terminal)

```bash
curl -X POST \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/vehicle-history-sheet/create-or-update" \
  -H "Authorization: Bearer VOTRE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "vehicleId": "votre-vehicle-id",
    "immatriculation": "AB-123-CD",
    "intervention": {
      "date": "2026-01-28",
      "type": "vidange",
      "lieu": "Garage Test",
      "kilometrage": 50000,
      "cout": 120
    }
  }'
```

---

## 📋 Checklist de Vérification

- [ ] Secret `GOOGLE_DRIVE_CREDENTIALS` configuré dans Supabase
- [ ] Secret `SUPABASE_URL` configuré (optionnel mais recommandé)
- [ ] Secret `SUPABASE_SERVICE_ROLE_KEY` configuré (optionnel mais recommandé)
- [ ] Service account Google a les permissions sur le dossier parent
- [ ] `PARENT_FOLDER_ID` est correct dans le code
- [ ] Les logs Supabase sont consultés pour identifier l'erreur exacte
- [ ] La fonction a été redéployée après modification des secrets

---

## 🔗 Liens Utiles

- **Dashboard Supabase** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
- **Edge Functions** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
- **Logs** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/vehicle-history-sheet/logs
- **Secrets** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/vehicle-history-sheet/settings

---

## 💡 Prochaines Étapes

1. **Consultez les logs** dans Supabase Dashboard pour voir exactement où l'erreur se produit
2. **Suivez le guide** ci-dessus selon le message d'erreur trouvé
3. **Testez à nouveau** la création d'intervention
4. **Si le problème persiste**, partagez les logs détaillés pour un diagnostic plus précis
