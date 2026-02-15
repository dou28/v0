# 📚 Guide Complet - Résolution du Problème de Quota Google Drive

**Date :** 28 janvier 2026  
**Statut :** ✅ Application fonctionnelle (gestion gracieuse des erreurs)  
**Problème :** Quota Google Drive dépassé - Sheets ne peuvent pas être créés

---

## ✅ État Actuel

### Ce qui Fonctionne

- ✅ **Création d'interventions** : Fonctionne parfaitement
- ✅ **Gestion d'erreur gracieuse** : L'intervention est créée même si le Sheet échoue
- ✅ **Message utilisateur** : Toast informatif affiché
- ✅ **Permissions** : Service account a accès au dossier
- ✅ **Fonction de nettoyage** : Prête à être utilisée

### Ce qui Ne Fonctionne Pas

- ❌ **Création de Sheets** : Bloquée par le quota Google Drive
- ❌ **Mise à jour de Sheets** : Bloquée par le quota

---

## 🎯 Solutions Disponibles

### Solution 1 : Libérer de l'Espace Google Drive (Recommandé)

#### Option A : Via l'API (Automatique)

**Utilisez la fonction de nettoyage créée :**

1. **Via Dashboard Supabase** :
   - https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
   - Onglet "Invoke"
   - Route : `POST /delete-duplicates`
   - Cliquez sur "Invoke"

2. **Via Script PowerShell** :
   ```powershell
   cd "Gestion MCO/gestion-mco"
   .\nettoyer-sheets.ps1
   ```

#### Option B : Via Google Drive Web (Manuel)

1. **Allez sur** : https://drive.google.com
2. **Recherchez** les fichiers volumineux ou inutiles
3. **Supprimez-les**
4. **Videz la corbeille** : https://drive.google.com/drive/trash

#### Option C : Vérifier le Quota

1. **Allez sur** : https://drive.google.com/drive/quota
2. **Vérifiez** l'espace utilisé
3. **Identifiez** les fichiers qui prennent le plus d'espace

---

### Solution 2 : Utiliser un Compte Google avec Plus d'Espace

Si le service account actuel est limité à 15 Go (quota gratuit) :

1. **Créez un compte Google Workspace** (si vous n'en avez pas)
   - Plus d'espace de stockage (30 Go minimum)
   - https://workspace.google.com

2. **Créez un nouveau service account** dans ce compte
   - https://console.cloud.google.com/iam-admin/serviceaccounts

3. **Configurez les nouveaux credentials** dans Supabase
   ```bash
   cd "Gestion MCO/gestion-mco"
   $env:SUPABASE_ACCESS_TOKEN = "sbp_f0cca18ec8f57ca57cca04287841ce753f42b6f9"
   supabase secrets set GOOGLE_DRIVE_CREDENTIALS='{"client_email":"...","private_key":"..."}'
   ```

4. **Redéployez les fonctions** :
   ```bash
   supabase functions deploy vehicle-history-sheet
   supabase functions deploy cleanup-google-sheets
   ```

---

### Solution 3 : Désactiver Temporairement la Création de Sheets

Si vous ne pouvez pas libérer d'espace immédiatement, vous pouvez désactiver temporairement la création automatique de Sheets :

**Fichier :** `src/components/VehiclesManager.tsx`

**Ligne ~682** : Commentez ou supprimez le bloc qui appelle `vehicle-history-sheet`

```typescript
// Temporairement désactivé - Quota Google Drive dépassé
/*
if (selectedVehicle.immatriculation) {
  // ... code de création de Sheet
}
*/
```

**Note :** Les interventions continueront d'être créées, mais les Sheets ne seront pas créés/mis à jour.

---

## 🔍 Diagnostic Automatique

### Utiliser le Diagnostic

La fonction `cleanup-google-sheets` a une route de diagnostic automatique :

**Via Dashboard :**
- Route : `GET /diagnostic`
- Affiche : Credentials, Access Token, Folder Access, Sheets, Quota, Recommandations

**Via Script :**
```powershell
.\nettoyer-sheets.ps1
```

Le script affiche automatiquement le diagnostic au démarrage.

---

## 📊 Comportement Actuel de l'Application

### Quand Vous Créez une Intervention

1. ✅ **L'intervention est créée** dans Supabase
2. ⚠️ **La fonction essaie de créer/mettre à jour le Sheet**
3. ❌ **Erreur 507** : Quota dépassé
4. ✅ **Message toast affiché** : "Quota Google Drive dépassé. L'intervention a été créée mais le Sheet n'a pas pu être mis à jour."
5. ✅ **Vous pouvez continuer à travailler** (non bloquant)

### Avantages de cette Approche

- ✅ **Pas de perte de données** : Les interventions sont toujours créées
- ✅ **Transparence** : L'utilisateur est informé du problème
- ✅ **Non bloquant** : L'application reste utilisable
- ✅ **Réversible** : Une fois le quota libéré, les Sheets seront créés automatiquement

---

## 🛠️ Outils Disponibles

### 1. Fonction cleanup-google-sheets

**Routes disponibles :**
- `GET /list` : Lister tous les Sheets
- `GET /quota` : Vérifier le quota
- `GET /diagnostic` : Diagnostic automatique complet
- `POST /delete` : Supprimer un Sheet spécifique
- `POST /delete-duplicates` : Supprimer les doublons

**Dashboard :** https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets

### 2. Script PowerShell nettoyer-sheets.ps1

**Utilisation :**
```powershell
cd "Gestion MCO/gestion-mco"
.\nettoyer-sheets.ps1
```

**Fonctionnalités :**
- Diagnostic automatique
- Vérification du quota
- Liste des Sheets
- Suppression des doublons (avec confirmation)

---

## 📋 Checklist de Résolution

### Étape 1 : Diagnostic

- [ ] Exécuter `.\nettoyer-sheets.ps1` pour voir le diagnostic
- [ ] Vérifier les recommandations affichées
- [ ] Consulter les logs Supabase si nécessaire

### Étape 2 : Libérer l'Espace

**Option A : Nettoyage automatique**
- [ ] Exécuter `POST /delete-duplicates` via Dashboard
- [ ] Vérifier l'espace libéré

**Option B : Nettoyage manuel**
- [ ] Ouvrir Google Drive
- [ ] Supprimer les fichiers inutiles
- [ ] Vider la corbeille

**Option C : Upgrade compte**
- [ ] Créer compte Google Workspace
- [ ] Configurer nouveau service account
- [ ] Mettre à jour les credentials

### Étape 3 : Vérification

- [ ] Vérifier le quota : `GET /quota`
- [ ] Tester la création d'une intervention
- [ ] Vérifier que le Sheet est créé

---

## 🔗 Liens Utiles

### Supabase
- **Dashboard** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
- **Fonction vehicle-history-sheet** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/vehicle-history-sheet
- **Fonction cleanup-google-sheets** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/cleanup-google-sheets
- **Logs** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/vehicle-history-sheet/logs

### Google Drive
- **Dossier cible** : https://drive.google.com/drive/folders/1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32
- **Quota** : https://drive.google.com/drive/quota
- **Corbeille** : https://drive.google.com/drive/trash
- **Service Accounts** : https://console.cloud.google.com/iam-admin/serviceaccounts

### Google Workspace
- **Créer un compte** : https://workspace.google.com

---

## 📝 Documentation Associée

- `SOLUTION-QUOTA-GOOGLE-DRIVE.md` : Guide détaillé pour résoudre le quota
- `GUIDE-NETTOYAGE-SHEETS.md` : Guide d'utilisation de la fonction de nettoyage
- `VERIFICATION-PERMISSIONS-GOOGLE-DRIVE.md` : Guide des permissions
- `DIAGNOSTIC-0-SHEETS.md` : Diagnostic si 0 Sheets trouvés
- `CORRECTION-ERREURS-INTERVENTIONS.md` : Corrections du type d'intervention

---

## ✅ Résumé

**État :** ✅ Application fonctionnelle avec gestion gracieuse des erreurs

**Problème :** Quota Google Drive dépassé

**Impact :** Les Sheets ne peuvent pas être créés, mais les interventions sont créées normalement

**Solution :** Libérer de l'espace Google Drive (voir solutions ci-dessus)

**Outils disponibles :** Fonction de nettoyage automatique + Script PowerShell

---

## 💡 Recommandation

**Action immédiate :** Utilisez la fonction de nettoyage pour supprimer les doublons et libérer de l'espace :

```powershell
cd "Gestion MCO/gestion-mco"
.\nettoyer-sheets.ps1
```

Si des doublons sont détectés, confirmez la suppression pour libérer de l'espace automatiquement.

Une fois l'espace libéré, les Sheets seront créés automatiquement lors de la prochaine création d'intervention.
