# 🧹 Guide de Nettoyage des Google Sheets

**Date :** 28 janvier 2026  
**Problème :** Le service account n'est pas un compte accessible, donc impossible de supprimer manuellement les Sheets

---

## 🎯 Solution : Script de Nettoyage Automatique

J'ai créé une fonction Edge Supabase `cleanup-google-sheets` qui permet de :
- ✅ Lister tous les Sheets dans le dossier
- ✅ Trouver les doublons automatiquement
- ✅ Supprimer les doublons (garde le plus récent)
- ✅ Supprimer un Sheet spécifique
- ✅ Vérifier le quota de stockage

---

## 📦 Déploiement de la Fonction

### Étape 1 : Déployer la Fonction

```powershell
cd "Gestion MCO/gestion-mco"
$env:SUPABASE_ACCESS_TOKEN = "sbp_f0cca18ec8f57ca57cca04287841ce753f42b6f9"
supabase functions deploy cleanup-google-sheets
```

### Étape 2 : Vérifier le Déploiement

Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets

---

## 🧪 Utilisation de la Fonction

### Option 1 : Via le Dashboard Supabase (Recommandé)

1. **Allez sur** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
2. **Onglet "Invoke"**
3. **Testez les routes** :

#### A. Lister tous les Sheets

**Route :** `GET /list`

**Résultat :** Liste tous les Sheets avec leurs IDs, noms, dates de création, et identifie les doublons.

#### B. Vérifier le Quota

**Route :** `GET /quota`

**Résultat :** Affiche l'espace utilisé et disponible.

#### C. Supprimer les Doublons

**Route :** `POST /delete-duplicates`

**Résultat :** Supprime automatiquement les Sheets en double (garde le plus récent de chaque groupe).

#### D. Supprimer un Sheet Spécifique

**Route :** `POST /delete`

**Body :**
```json
{
  "sheetId": "1ABC...XYZ"
}
```

---

### Option 2 : Via cURL (Terminal)

#### Lister les Sheets

```bash
curl -X GET \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/list" \
  -H "Authorization: Bearer VOTRE_ANON_KEY"
```

#### Vérifier le Quota

```bash
curl -X GET \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/quota" \
  -H "Authorization: Bearer VOTRE_ANON_KEY"
```

#### Supprimer les Doublons

```bash
curl -X POST \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/delete-duplicates" \
  -H "Authorization: Bearer VOTRE_ANON_KEY" \
  -H "Content-Type: application/json"
```

#### Supprimer un Sheet Spécifique

```bash
curl -X POST \
  "https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-google-sheets/delete" \
  -H "Authorization: Bearer VOTRE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"sheetId": "1ABC...XYZ"}'
```

---

## 📋 Procédure Recommandée

### Étape 1 : Vérifier le Quota

```bash
# Via Dashboard Supabase ou cURL
GET /quota
```

**Vérifiez :**
- Espace utilisé : X Go
- Espace disponible : Y Go
- Pourcentage utilisé : Z%

### Étape 2 : Lister les Sheets

```bash
# Via Dashboard Supabase ou cURL
GET /list
```

**Analysez :**
- Nombre total de Sheets
- Sheets en double (identifiés automatiquement)
- Dates de création (pour identifier les anciens)

### Étape 3 : Supprimer les Doublons

```bash
# Via Dashboard Supabase ou cURL
POST /delete-duplicates
```

**Résultat :**
- Les doublons sont supprimés automatiquement
- Le Sheet le plus récent de chaque groupe est conservé
- Liste des IDs supprimés retournée

### Étape 4 : Vérifier à Nouveau le Quota

```bash
# Via Dashboard Supabase ou cURL
GET /quota
```

**Vérifiez :** L'espace libéré

---

## ⚠️ Précautions

### Avant de Supprimer

1. **Vérifiez la liste** des Sheets avec `GET /list`
2. **Identifiez les doublons** (affichés dans la réponse)
3. **Vérifiez les dates** de création/modification
4. **Confirmez** que vous voulez supprimer les doublons

### Suppression des Doublons

- ✅ **Sécurisé** : Garde toujours le Sheet le plus récent
- ✅ **Automatique** : Identifie les doublons par nom
- ✅ **Réversible** : Les Sheets sont dans la corbeille Google Drive (peuvent être restaurés)

### Suppression Manuelle

- ⚠️ **Attention** : La suppression d'un Sheet spécifique est **définitive** (après vidage de la corbeille)
- ⚠️ **Vérifiez** l'ID avant de supprimer

---

## 🔍 Exemple de Réponse

### GET /list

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
    },
    ...
  ],
  "duplicates": [
    {
      "count": 3,
      "sheetIds": ["1ABC...", "1DEF...", "1GHI..."]
    }
  ]
}
```

### POST /delete-duplicates

```json
{
  "success": true,
  "deleted": 5,
  "errors": 0,
  "deletedIds": ["1DEF...", "1GHI...", ...],
  "errorIds": []
}
```

### GET /quota

```json
{
  "success": true,
  "quota": {
    "limit": "16106127360",
    "usage": "15000000000",
    "usageInDrive": "14000000000",
    "usageInDriveTrash": "1000000000"
  }
}
```

---

## 🚀 Script PowerShell Rapide

Créez un fichier `nettoyer-sheets.ps1` :

```powershell
# Configuration
$projectId = "pqfatdcrzmvqlolnmxkb"
$anonKey = "VOTRE_ANON_KEY"

# 1. Vérifier le quota
Write-Host "📊 Vérification du quota..." -ForegroundColor Cyan
$quota = Invoke-RestMethod -Uri "https://$projectId.supabase.co/functions/v1/cleanup-google-sheets/quota" -Headers @{Authorization = "Bearer $anonKey"}
Write-Host "Espace utilisé: $([math]::Round([int]$quota.quota.usage / 1GB, 2)) Go / $([math]::Round([int]$quota.quota.limit / 1GB, 2)) Go" -ForegroundColor Yellow

# 2. Lister les Sheets
Write-Host "`n📋 Liste des Sheets..." -ForegroundColor Cyan
$sheets = Invoke-RestMethod -Uri "https://$projectId.supabase.co/functions/v1/cleanup-google-sheets/list" -Headers @{Authorization = "Bearer $anonKey"}
Write-Host "Total: $($sheets.total) Sheets" -ForegroundColor White
Write-Host "Doublons: $($sheets.duplicates.Count) groupes" -ForegroundColor $(if ($sheets.duplicates.Count -gt 0) { "Red" } else { "Green" })

# 3. Supprimer les doublons (si demandé)
if ($sheets.duplicates.Count -gt 0) {
    $confirm = Read-Host "`nSupprimer les doublons ? (O/N)"
    if ($confirm -eq "O" -or $confirm -eq "o") {
        Write-Host "🧹 Suppression des doublons..." -ForegroundColor Cyan
        $result = Invoke-RestMethod -Uri "https://$projectId.supabase.co/functions/v1/cleanup-google-sheets/delete-duplicates" -Method POST -Headers @{Authorization = "Bearer $anonKey"} -ContentType "application/json"
        Write-Host "✅ $($result.deleted) Sheets supprimés" -ForegroundColor Green
    }
}
```

---

## 🔗 Liens Utiles

- **Dashboard Supabase** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions
- **Fonction cleanup-google-sheets** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
- **Google Drive Quota** : https://drive.google.com/drive/quota

---

## ✅ Checklist

- [ ] Fonction `cleanup-google-sheets` déployée
- [ ] Quota vérifié
- [ ] Liste des Sheets obtenue
- [ ] Doublons identifiés
- [ ] Doublons supprimés (si nécessaire)
- [ ] Quota vérifié à nouveau
- [ ] Espace libéré confirmé

---

## 💡 Alternative : Utiliser un Compte Google Personnel

Si vous préférez utiliser un compte Google personnel (avec plus d'espace) :

1. **Créez un nouveau service account** lié à votre compte Google personnel
2. **Configurez les nouveaux credentials** dans Supabase
3. **Migrez les Sheets existants** si nécessaire

Voir `SOLUTION-QUOTA-GOOGLE-DRIVE.md` pour plus de détails.
