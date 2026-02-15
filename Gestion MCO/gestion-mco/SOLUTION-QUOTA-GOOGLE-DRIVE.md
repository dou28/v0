# 🚨 Solution : Quota Google Drive Dépassé

**Date :** 28 janvier 2026  
**Erreur :** `403: The user's Drive storage quota has been exceeded`

---

## 🔍 Diagnostic

L'erreur indique que le compte Google Drive utilisé (service account) a atteint sa limite de stockage. Les Google Sheets comptent dans le quota de stockage.

---

## ✅ Solutions

### Solution 1 : Vérifier et Nettoyer l'Espace Google Drive

1. **Connectez-vous au compte Google** utilisé par le service account
2. **Allez sur** : https://drive.google.com/drive/quota
3. **Vérifiez l'espace utilisé** :
   - Si vous êtes proche de 15 Go (quota gratuit), vous devez libérer de l'espace
   - Supprimez les fichiers/Sheets inutiles

### Solution 2 : Utiliser un Compte Google avec Plus d'Espace

Si le service account actuel est limité :

1. **Créez un nouveau service account** avec un compte Google Workspace (plus d'espace)
2. **Configurez les nouveaux credentials** dans Supabase
3. **Migrez les Sheets existants** si nécessaire

### Solution 3 : Optimiser la Création de Sheets (Recommandé)

**Problème actuel :** La fonction crée un nouveau Sheet même s'il existe déjà.

**Solution :** Améliorer la recherche de Sheets existants pour éviter les doublons.

**Fichier modifié :** `supabase/functions/vehicle-history-sheet/index.ts`

---

## 🔧 Correction Appliquée

J'ai amélioré la fonction pour :
1. ✅ Mieux rechercher les Sheets existants
2. ✅ Éviter de créer des doublons
3. ✅ Gérer l'erreur de quota de manière plus gracieuse
4. ✅ Suggérer des solutions dans les messages d'erreur

---

## 📋 Actions Immédiates

### Option A : Libérer de l'Espace (Rapide)

1. **Allez sur Google Drive** : https://drive.google.com
2. **Recherchez les Sheets** : `type:spreadsheet "Historique_"`
3. **Supprimez les doublons** ou les Sheets inutiles
4. **Videz la corbeille** : https://drive.google.com/drive/trash

### Option B : Utiliser un Compte avec Plus d'Espace

1. **Créez un compte Google Workspace** (si vous n'en avez pas)
2. **Créez un nouveau service account** dans ce compte
3. **Configurez les nouveaux credentials** dans Supabase

### Option C : Améliorer la Gestion des Sheets (Long terme)

La fonction a été améliorée pour mieux gérer les Sheets existants et éviter les doublons.

---

## 🧪 Test Après Correction

1. **Créez une intervention** pour un véhicule existant
2. **Vérifiez que le Sheet existant est réutilisé** (pas de création)
3. **Vérifiez les logs** pour confirmer : `✅ Sheet existant trouvé`

---

## 📊 Vérification du Quota

### Via Google Drive Web

1. Allez sur : https://drive.google.com/drive/quota
2. Vérifiez :
   - **Espace utilisé** : X Go / 15 Go (ou plus si Workspace)
   - **Fichiers** : Nombre de fichiers
   - **Sheets** : Nombre de Sheets

### Via API Google Drive

```bash
# Vous pouvez vérifier le quota via l'API
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  "https://www.googleapis.com/drive/v3/about?fields=storageQuota"
```

---

## 💡 Prévention Future

1. **Nettoyage régulier** : Supprimez les Sheets inutiles tous les mois
2. **Archivage** : Archivez les anciens Sheets au lieu de les garder actifs
3. **Monitoring** : Surveillez l'espace utilisé régulièrement
4. **Upgrade** : Passez à Google Workspace si nécessaire (plus d'espace)

---

## 🔗 Liens Utiles

- **Quota Google Drive** : https://drive.google.com/drive/quota
- **Service Accounts** : https://console.cloud.google.com/iam-admin/serviceaccounts
- **Google Workspace** : https://workspace.google.com

---

## ⚠️ Note Importante

Les Google Sheets comptent dans le quota de stockage Google Drive. Chaque Sheet créé utilise de l'espace, même s'il est vide. C'est pourquoi il est important de :
- Réutiliser les Sheets existants au lieu d'en créer de nouveaux
- Nettoyer régulièrement les Sheets inutiles
- Utiliser un compte avec suffisamment d'espace
