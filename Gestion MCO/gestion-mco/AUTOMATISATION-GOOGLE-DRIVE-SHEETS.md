# 🚀 Système d'Automatisation Google Drive & Sheets (v2.0)

## 📋 Vue d'ensemble

Ce système automatise complètement la gestion des historiques d'intervention en connectant l'application à Google Drive et Google Sheets :

1. **Upload automatique des factures** vers Google Drive dans des dossiers organisés par immatriculation
2. **Création de Sheets individuels** par véhicule pour l'historique des interventions
3. **Mise à jour automatique** des Sheets à chaque nouvelle intervention

---

## 🔧 Configuration Requise

### 1. Exécuter le script SQL

Dans votre dashboard Supabase, exécutez :

```sql
-- Fichier: supabase-scripts/add-history-sheet-url-column.sql
```

Ce script ajoute la colonne `history_sheet_url` à la table `vehicles`.

### 2. Déployer les Edge Functions

Deux nouvelles Edge Functions doivent être déployées :

#### A. `vehicle-history-sheet`
```bash
cd "Gestion MCO/gestion-mco"
supabase functions deploy vehicle-history-sheet
```

#### B. `vehicle-folder-upload`
```bash
supabase functions deploy vehicle-folder-upload
```

### 3. Vérifier les Secrets Supabase

Assurez-vous que les secrets suivants sont configurés dans Supabase :

- `GOOGLE_DRIVE_CREDENTIALS` : JSON du Service Account Google
- `SUPABASE_URL` : URL de votre projet Supabase
- `SUPABASE_SERVICE_ROLE_KEY` : Clé de service Supabase

---

## 📁 Structure Google Drive

### Dossier Parent
- **ID** : `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
- **Structure** :
  ```
  PARENT_FOLDER/
    ├── [IMMAT1]/
    │   ├── 28-01-2026.pdf
    │   ├── 15-02-2026.pdf
    │   └── ...
    ├── [IMMAT2]/
    │   └── ...
    └── Historique_[IMMAT1].xlsx
    └── Historique_[IMMAT2].xlsx
  ```

### Dossiers par Véhicule
- Chaque véhicule a son propre dossier nommé avec son **immatriculation**
- Les factures sont nommées : `DD-MM-YYYY.pdf` (ou extension d'origine)

### Sheets par Véhicule
- Chaque véhicule a son propre Sheet nommé : `Historique_[IMMAT]`
- Colonnes : Date | Type | Garage | Kilométrage | Prix | Commentaire
- Partagé en **lecture seule** pour tous (lien public)

---

## 🔄 Fonctionnement Automatique

### Lors de l'ajout d'une intervention :

1. **Upload des factures** → Google Drive
   - Création automatique du dossier `[IMMAT]` si nécessaire
   - Upload avec nom formaté `DD-MM-YYYY.pdf`

2. **Mise à jour du Sheet** → Google Sheets
   - Création du Sheet `Historique_[IMMAT]` si nécessaire
   - Ajout d'une nouvelle ligne avec les données de l'intervention
   - Mise à jour de `history_sheet_url` dans la table `vehicles`

3. **Fallback R2** (si Google Drive échoue)
   - Les factures sont toujours uploadées vers R2 comme avant
   - L'intervention est créée même si l'automatisation Google échoue

---

## 🎯 Interface Utilisateur

### Bouton "Ouvrir l'Historique"

Dans le panneau des interventions d'un véhicule, un nouveau bouton apparaît :

- **Emplacement** : À côté du bouton "Ajouter"
- **Action** : Ouvre le Google Sheet dans un nouvel onglet
- **Visibilité** : Uniquement si `history_sheet_url` est défini pour le véhicule

---

## 📊 Format des Sheets

Chaque Sheet contient :

| Date | Type | Garage | Kilométrage | Prix | Commentaire |
|------|------|--------|-------------|------|-------------|
| 28-01-2026 | Vidange | Garage X | 15000 | 120€ | ... |
| 15-02-2026 | Révision | Garage Y | 20000 | 350€ | ... |

- **Date** : Format `DD-MM-YYYY`
- **Prix** : Format `XXX€`
- **Kilométrage** : Nombre entier

---

## 🔍 Vérification

### Vérifier qu'un Sheet existe

1. Ouvrir le véhicule dans l'application
2. Vérifier que le bouton "Ouvrir l'Historique" est visible
3. Cliquer pour ouvrir le Sheet

### Vérifier l'upload des factures

1. Aller sur Google Drive
2. Ouvrir le dossier parent `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`
3. Vérifier qu'un dossier existe pour chaque immatriculation
4. Vérifier que les factures sont nommées `DD-MM-YYYY.pdf`

---

## ⚠️ Notes Importantes

- **Permissions** : Les Sheets sont partagés en lecture seule pour tous (lien public)
- **Performance** : Les uploads sont asynchrones et n'bloquent pas la création de l'intervention
- **Erreurs** : Les erreurs Google Drive/Sheets sont loggées mais n'empêchent pas l'intervention d'être créée
- **Fallback** : Le système R2 reste actif comme solution de secours

---

## 🐛 Dépannage

### Le bouton "Ouvrir l'Historique" n'apparaît pas

- Vérifier que `history_sheet_url` est défini dans la table `vehicles`
- Vérifier que l'Edge Function `vehicle-history-sheet` est déployée
- Vérifier les logs Supabase pour les erreurs

### Les factures ne s'uploadent pas

- Vérifier que l'Edge Function `vehicle-folder-upload` est déployée
- Vérifier que `GOOGLE_DRIVE_CREDENTIALS` est correctement configuré
- Vérifier que le Service Account a accès au dossier parent

### Le Sheet n'est pas créé

- Vérifier les logs de l'Edge Function `vehicle-history-sheet`
- Vérifier que le Service Account a les permissions Google Sheets API
- Vérifier que le quota Google Drive n'est pas dépassé
