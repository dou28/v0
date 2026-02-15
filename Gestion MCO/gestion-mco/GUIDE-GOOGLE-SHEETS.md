# 📊 Guide Google Sheets - Synchronisation Automatique

## 🎯 Fonctionnalité

Chaque entreprise a maintenant un **Google Sheets** qui se met à jour automatiquement avec toutes les données :
- ✅ **Véhicules** (marque, modèle, immatriculation, kilométrage, etc.)
- ✅ **Chauffeurs** (nom, prénom, téléphone, email, statut)
- ✅ **Crédits** (montant, solde actuel, dates, banque, type)

Le Sheets est :
- 📥 **Téléchargeable** en format Excel (.xlsx)
- 🔄 **Synchronisé automatiquement** à chaque modification
- 🌐 **Accessible** directement dans Google Sheets
- 💾 **Persistant** - reste lié à l'entreprise

## 📋 Configuration Requise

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

2. **Se connecter à Supabase** :
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

3. **Vérifier les secrets** :
   ```bash
   # Le secret GOOGLE_DRIVE_CREDENTIALS doit déjà être configuré
   # (utilisé aussi pour Google Drive)
   ```

4. **Déployer la fonction** :
   ```bash
   cd "Gestion MCO/gestion-mco"
   supabase functions deploy google-sheets
   ```

5. **Récupérer l'URL de la fonction** :
   Après le déploiement, notez l'URL :
   ```
   https://YOUR_PROJECT.supabase.co/functions/v1/google-sheets
   ```

### Étape 3 : Configurer les variables d'environnement

Ajoutez dans votre fichier `.env` :

```env
# Google Sheets API
VITE_GOOGLE_SHEETS_API_URL=https://YOUR_PROJECT.supabase.co/functions/v1/google-sheets
```

**Remplacez** `YOUR_PROJECT` par votre ID de projet Supabase.

## 🚀 Utilisation

### Créer le Sheet pour une entreprise

1. Allez dans **Documents** de votre entreprise
2. Vous verrez une carte **"Sheet de l'entreprise"**
3. Cliquez sur **"Créer le Sheet"**
4. Le Sheet sera créé dans Google Drive avec 3 onglets :
   - **Véhicules**
   - **Chauffeurs**
   - **Crédits**

### Synchroniser manuellement

Cliquez sur le bouton **"Synchroniser"** pour mettre à jour immédiatement le Sheet avec les dernières données.

### Télécharger le Sheet

1. Cliquez sur **"Télécharger (Excel)"**
2. Le fichier `.xlsx` sera téléchargé
3. Vous pouvez l'ouvrir dans Excel, Google Sheets, etc.

### Ouvrir dans Google Sheets

Cliquez sur **"Ouvrir dans Google Sheets"** pour accéder directement au Sheet en ligne.

## 🔄 Synchronisation Automatique

Le Sheet se met à jour **automatiquement** (avec un délai de 5 secondes) quand :
- ✅ Un véhicule est ajouté, modifié ou supprimé
- ✅ Un chauffeur est ajouté, modifié ou supprimé
- ✅ Les informations de crédit d'un véhicule changent

**Note** : La synchronisation automatique ne fonctionne que si le Sheet a déjà été créé.

## 📊 Structure du Sheet

### Onglet "Véhicules"
| Marque | Modèle | Couleur | Immatriculation | Année | Kilométrage | Type | Statut |
|--------|--------|---------|-----------------|-------|-------------|------|--------|

### Onglet "Chauffeurs"
| Nom | Prénom | Téléphone | Email | Statut | Véhicule assigné |
|-----|--------|-----------|-------|--------|------------------|

### Onglet "Crédits"
| Véhicule | Immatriculation | Date début | Montant | Solde | Date fin | Banque | Type | Mensualité |
|----------|-----------------|------------|---------|-------|----------|--------|------|------------|

## 🔧 Dépannage

### Le Sheet ne se crée pas

1. Vérifiez que l'Edge Function est déployée
2. Vérifiez que `VITE_GOOGLE_SHEETS_API_URL` est configuré dans `.env`
3. Vérifiez les logs de l'Edge Function dans Supabase Dashboard

### La synchronisation ne fonctionne pas

1. Vérifiez que le Sheet existe (créé au moins une fois)
2. Vérifiez que les changements sont bien enregistrés dans Supabase
3. Vérifiez les logs de la console (F12) pour les erreurs

### Erreur "Google Drive credentials not configured"

1. Vérifiez que le secret `GOOGLE_DRIVE_CREDENTIALS` est configuré dans Supabase
2. Redéployez l'Edge Function après avoir ajouté le secret

## 📝 Notes Importantes

- ⚠️ **Un seul Sheet par entreprise** : Si vous créez un nouveau Sheet, l'ancien reste mais n'est plus synchronisé
- 🔒 **Permissions** : Seuls les membres de l'organisation peuvent voir et gérer le Sheet
- 💾 **Stockage** : Le Sheet est stocké dans Google Drive (compte service)
- 🔄 **Synchronisation** : Les modifications dans le Sheet Google ne sont **PAS** synchronisées vers l'application (unidirectionnel : App → Sheet)

## 🎉 C'est tout !

Votre entreprise a maintenant un Sheet synchronisé automatiquement avec toutes ses données !
