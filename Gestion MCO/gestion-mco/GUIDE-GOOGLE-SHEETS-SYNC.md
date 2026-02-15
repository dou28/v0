# 📊 Guide : Google Sheets Synchronisé par Entreprise

## 🎯 Fonctionnalité

Chaque entreprise dispose d'un **Google Sheets** qui se met à jour automatiquement avec toutes les données :
- ✅ **Véhicules** (marque, modèle, immatriculation, kilométrage, etc.)
- ✅ **Chauffeurs** (nom, prénom, téléphone, email, statut, etc.)
- ✅ **Crédits** (montant, solde, dates, banque, type, etc.)

Le Sheets est :
- 📱 **Accessible** dans la section Documents de chaque entreprise
- 🔄 **Synchronisé automatiquement** à chaque modification
- 📥 **Téléchargeable** au format Excel (.xlsx)
- ☁️ **Stocké sur Google Drive** et synchronisable avec Google Sheets Desktop

## 🔧 Configuration

### Étape 1 : Exécuter le script SQL

Dans votre dashboard Supabase, exécutez :

```sql
-- Fichier: supabase-scripts/create-organization-sheets-table.sql
```

Ce script crée la table `organization_sheets` pour stocker les informations des Sheets.

### Étape 2 : Déployer l'Edge Function

1. **Installer Supabase CLI** (si pas déjà fait) :
   ```bash
   npm install -g supabase
   ```

2. **Se connecter à votre projet** :
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

3. **Déployer la fonction** :
   ```bash
   cd "Gestion MCO/gestion-mco"
   supabase functions deploy google-sheets
   ```

4. **Récupérer l'URL de la fonction** :
   Après le déploiement, notez l'URL :
   ```
   https://YOUR_PROJECT.supabase.co/functions/v1/google-sheets
   ```

### Étape 3 : Configurer les variables d'environnement

Ajoutez dans votre fichier `.env` :

```env
# Google Sheets (utilise la même base que Google Drive)
VITE_GOOGLE_SHEETS_API_URL=https://YOUR_PROJECT.supabase.co/functions/v1/google-sheets
```

**Note** : Si vous avez déjà configuré `VITE_GOOGLE_DRIVE_UPLOAD_URL`, l'URL sera automatiquement déduite. Sinon, définissez `VITE_GOOGLE_SHEETS_API_URL` explicitement.

### Étape 4 : Vérifier les credentials Google

Assurez-vous que les credentials Google sont configurés dans Supabase :

```bash
# Les credentials doivent être déjà configurés pour Google Drive
# Vérifiez avec :
supabase secrets list
```

Si `GOOGLE_DRIVE_CREDENTIALS` n'existe pas, configurez-le :

```bash
$credentials = Get-Content "path/to/credentials.json" -Raw
supabase secrets set GOOGLE_DRIVE_CREDENTIALS="$($credentials -replace '\r?\n', '')"
```

## 📖 Utilisation

### Créer un Sheet pour une entreprise

1. Allez dans **Documents** de votre entreprise
2. Dans la section **"Sheet de l'entreprise"**, cliquez sur **"Créer le Sheet"**
3. Le Sheet sera créé automatiquement sur Google Drive avec 3 onglets :
   - **Véhicules**
   - **Chauffeurs**
   - **Crédits**

### Synchroniser manuellement

Cliquez sur le bouton **"Synchroniser"** pour mettre à jour immédiatement le Sheet avec les dernières données.

### Synchronisation automatique

Le Sheet se met à jour **automatiquement** (avec un délai de 5 secondes) quand :
- Un véhicule est créé, modifié ou supprimé
- Un chauffeur est créé, modifié ou supprimé
- Les informations de crédit d'un véhicule changent

### Télécharger le Sheet

1. Cliquez sur **"Télécharger (Excel)"** pour télécharger le fichier `.xlsx`
2. Le fichier peut être ouvert dans Excel, Google Sheets, ou LibreOffice
3. Si vous avez Google Sheets Desktop installé, le fichier se synchronisera automatiquement

### Ouvrir dans Google Sheets

Cliquez sur **"Ouvrir dans Google Sheets"** pour ouvrir le Sheet directement dans votre navigateur.

## 🔄 Synchronisation avec Google Sheets Desktop

Si vous avez **Google Sheets Desktop** installé :

1. Téléchargez le fichier Excel
2. Ouvrez-le avec Google Sheets Desktop
3. Le fichier se synchronisera automatiquement avec Google Drive
4. Les modifications dans l'application se refléteront dans le fichier local

## 📋 Structure du Sheet

### Onglet "Véhicules"
- Marque
- Modèle
- Couleur
- Immatriculation
- Année
- Kilométrage
- Type
- Statut

### Onglet "Chauffeurs"
- Nom
- Prénom
- Téléphone
- Email
- Statut
- Véhicule assigné

### Onglet "Crédits"
- Véhicule
- Immatriculation
- Date début
- Montant
- Solde (calculé automatiquement)
- Date fin
- Banque
- Type
- Mensualité

## ⚠️ Notes importantes

- **Un seul Sheet par entreprise** : Si vous créez un nouveau Sheet, l'ancien reste mais n'est plus synchronisé
- **Délai de synchronisation** : Les mises à jour automatiques ont un délai de 5 secondes pour éviter trop de requêtes
- **Permissions** : Seuls les admins et créateurs de l'organisation peuvent créer/synchroniser le Sheet
- **Stockage** : Les Sheets sont stockés sur Google Drive avec les mêmes permissions que vos autres fichiers Drive

## 🐛 Dépannage

### Le Sheet ne se crée pas

1. Vérifiez que l'Edge Function est déployée
2. Vérifiez les credentials Google dans Supabase
3. Vérifiez les logs de l'Edge Function dans Supabase Dashboard

### La synchronisation ne fonctionne pas

1. Vérifiez que le Sheet existe (bouton "Créer le Sheet" si nécessaire)
2. Vérifiez les logs de la console (F12) pour voir les erreurs
3. Essayez une synchronisation manuelle

### Le téléchargement ne fonctionne pas

1. Vérifiez que vous êtes connecté à Google
2. Vérifiez les permissions du Sheet sur Google Drive
3. Essayez d'ouvrir le Sheet dans Google Sheets d'abord

## 🎉 C'est tout !

Votre système de Sheets synchronisés est maintenant opérationnel. Chaque entreprise aura son propre Sheet qui se met à jour automatiquement avec toutes les données importantes.
