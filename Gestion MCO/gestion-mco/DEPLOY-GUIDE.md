# 🚀 Guide de Déploiement

Ce guide explique comment déployer votre application en utilisant le script `deploy.ps1` avec le workflow GitHub Actions automatique.

## 📋 Prérequis

1. **Git configuré** avec votre identité :
   ```powershell
   git config user.name "Votre Nom"
   git config user.email "votre@email.com"
   ```

2. **Accès au dépôt GitHub** : `dou28/Gestion-Marchand-CO-Final`

3. **Node.js et npm installés**

## 🎯 Utilisation du Script de Déploiement

### Option 1 : Depuis la racine du projet

```powershell
# Depuis la racine (où se trouve deploy.ps1)
.\deploy.ps1 [patch|minor|major]
```

**Exemples :**
```powershell
# Patch version (0.1.26 -> 0.1.27) - Correction de bugs
.\deploy.ps1 patch

# Minor version (0.1.26 -> 0.2.0) - Nouvelles fonctionnalités
.\deploy.ps1 minor

# Major version (0.1.26 -> 1.0.0) - Changements majeurs
.\deploy.ps1 major

# Par défaut (patch si non spécifié)
.\deploy.ps1
```

### Option 2 : Depuis le dossier gestion-mco

```powershell
# Naviguer vers le dossier de l'application
cd "Gestion MCO\gestion-mco"

# Exécuter le script de déploiement
.\deploy.ps1 [patch|minor|major]
```

## 📝 Étapes du Déploiement

Le script `deploy.ps1` exécute automatiquement ces étapes :

1. ✅ **Vérification des dépendances** (`node_modules`)
2. ✅ **Lecture de la version actuelle** dans `package.json`
3. ✅ **Incrémentation de la version** (patch/minor/major)
4. ✅ **Mise à jour de `package.json`** avec la nouvelle version
5. ✅ **Vérification de l'icône** (`build/icon.ico`)
6. ✅ **Nettoyage des builds précédents** (`release/`, `dist/`)
7. ✅ **Build de l'application React** (`npm run build`)
8. ✅ **Commit, tag et push vers GitHub**
   - Commit du `package.json` modifié
   - Création du tag `vX.Y.Z`
   - Push du commit et du tag

## 🔄 Workflow GitHub Actions

Une fois le tag poussé, le **workflow GitHub Actions** se déclenche automatiquement :

1. 🏗️ **Build de l'application Vite**
2. 🪟 **Création du .exe Windows** avec Electron Builder
3. 📦 **Création de la Release GitHub** automatique
4. ⬆️ **Upload du .exe** dans la Release

## ⏱️ Temps de Build

- **Local** (script) : ~2-3 minutes
- **GitHub Actions** (workflow) : ~5-10 minutes

## 🔍 Vérification du Déploiement

### 1. Surveiller le Workflow GitHub Actions

```
https://github.com/dou28/Gestion-Marchand-CO-Final/actions
```

Le workflow apparaît automatiquement dès que le tag est poussé. Surveillez-le pour voir la progression du build.

### 2. Vérifier la Release

Une fois le workflow terminé, la release sera disponible ici :

```
https://github.com/dou28/Gestion-Marchand-CO-Final/releases
```

### 3. Télécharger le .exe

Dans la release, vous trouverez :
- `Gestion D'entreprises-0.1.27-Setup.exe` (Installeur)
- `Gestion D'entreprises-0.1.27-Portable.exe` (Portable, si configuré)

## 🐛 Résolution de Problèmes

### Erreur : "Git n'est pas configuré"

```powershell
git config user.name "Votre Nom"
git config user.email "votre@email.com"
```

### Erreur : "Failed to push to GitHub"

- Vérifiez votre connexion Internet
- Vérifiez que vous avez les droits d'écriture sur le dépôt
- Vérifiez que le dépôt distant est correct : `git remote -v`

### Erreur : "Workflow failed" sur GitHub

- Allez sur : https://github.com/dou28/Gestion-Marchand-CO-Final/actions
- Cliquez sur le workflow qui a échoué
- Consultez les logs pour voir l'erreur exacte

### Le .exe n'apparaît pas dans la Release

- Attendez que le workflow GitHub Actions soit terminé (5-10 minutes)
- Vérifiez les logs du workflow pour des erreurs
- Le workflow crée automatiquement la Release une fois le .exe buildé

## 📚 Commandes Utiles

```powershell
# Voir la version actuelle
(Get-Content "Gestion MCO\gestion-mco\package.json" | ConvertFrom-Json).version

# Voir les tags Git
git tag --list

# Voir les releases GitHub (via navigateur)
start "https://github.com/dou28/Gestion-Marchand-CO-Final/releases"

# Voir les workflows GitHub Actions (via navigateur)
start "https://github.com/dou28/Gestion-Marchand-CO-Final/actions"
```

## 💡 Conseils

1. **Utilisez `patch`** pour les corrections de bugs mineurs
2. **Utilisez `minor`** pour les nouvelles fonctionnalités
3. **Utilisez `major`** pour les changements majeurs ou incompatibles
4. **Ne créez pas de tag manuellement** - Le script le fait automatiquement
5. **Surveillez les Actions GitHub** pour voir le build en temps réel

## 🎉 C'est tout !

Le script `deploy.ps1` fait tout automatiquement. Il suffit de l'exécuter et de surveiller les Actions GitHub pour voir votre release être créée automatiquement !
