# ⚡ Installation Rapide de la Fonction RPC

## 🎯 Objectif

Installer la fonction `cleanup_test_data()` qui permet de nettoyer **automatiquement toutes les données de test** en contournant les restrictions RLS (Row Level Security).

## 🚀 Méthode la Plus Rapide (Windows)

### Exécutez ce script PowerShell :

```powershell
cd "Gestion MCO/gestion-mco"
.\supabase-scripts\EXECUTER-SQL-AUTOMATIQUE.ps1
```

Le script va :
1. ✅ Détecter si Supabase CLI est installé
2. ✅ Tenter d'exécuter le SQL automatiquement
3. ✅ Ouvrir le fichier SQL si l'installation automatique échoue
4. ✅ Vous donner des instructions claires

## 📋 Méthode Manuelle (Toujours Fonctionnelle)

### 1. Ouvrez le Dashboard Supabase SQL Editor

**Lien direct :** https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

### 2. Ouvrez le fichier SQL

**Chemin :** `supabase-scripts/cleanup-test-data-rpc.sql`

### 3. Copiez-Collez

1. Sélectionnez tout le contenu (Ctrl+A)
2. Copiez (Ctrl+C)
3. Collez dans l'éditeur SQL du dashboard (Ctrl+V)
4. Cliquez sur **"Run"** (ou Ctrl+Enter)

### 4. Vérification

Vous devriez voir : `Success. No rows returned`

## ✅ Après Installation

Une fois la fonction installée :

1. **Rechargez l'application** (F5 ou Ctrl+R)
2. **Allez dans DiagnosticCenter**
3. **Cliquez sur "Réparation Magique"**
4. La fonction RPC sera **automatiquement utilisée** et supprimera **toutes les données de test** (même celles protégées par RLS)

## 🔍 Vérifier que la Fonction Existe

Dans le dashboard Supabase SQL Editor, exécutez :

```sql
SELECT cleanup_test_data();
```

Cela devrait retourner un JSON avec le nombre de données nettoyées.

## 🐛 Dépannage

### Erreur : "permission denied"
→ Vérifiez que vous êtes connecté au bon projet Supabase

### Erreur : "function already exists"
→ La fonction est déjà installée ! Vous pouvez l'utiliser directement.

### Le script PowerShell ne fonctionne pas
→ Utilisez la méthode manuelle ci-dessus. Elle fonctionne toujours.

## 📊 Résultat Attendu

Après installation et utilisation de "Réparation Magique" :

- ✅ **Toutes les données de test supprimées** (organisations, notes, véhicules, etc.)
- ✅ **Aucune erreur RLS** (la fonction contourne RLS avec `SECURITY DEFINER`)
- ✅ **Message de succès** dans le toast : "X donnée(s) supprimée(s) avec succès"

## 🔒 Sécurité

- La fonction utilise `SECURITY DEFINER` pour contourner RLS
- Elle ne supprime **que** les données de test (commençant par `TEST_`, `TEST_TEMP_`, etc.)
- Les erreurs sont capturées et retournées dans le résultat JSON
- Aucune donnée de production n'est affectée
