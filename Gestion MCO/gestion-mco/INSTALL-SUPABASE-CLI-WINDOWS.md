# 📦 Installation Supabase CLI sur Windows

## ❌ Problème

L'installation via `npm install -g supabase` n'est **pas supportée**. Il faut utiliser un autre gestionnaire de paquets.

## ✅ Solution : Utiliser Scoop (Recommandé)

### Option 1 : Scoop (Le plus simple)

1. **Installer Scoop** (si pas déjà installé) :

```powershell
# Ouvrir PowerShell en tant qu'administrateur
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
irm get.scoop.sh | iex
```

2. **Installer Supabase CLI** :

```powershell
scoop bucket add extras
scoop install supabase
```

3. **Vérifier l'installation** :

```powershell
supabase --version
```

### Option 2 : Téléchargement direct (Alternative)

1. **Télécharger le binaire** :
   - Allez sur : https://github.com/supabase/cli/releases
   - Téléchargez `supabase_windows_amd64.zip` (dernière version)

2. **Extraire et ajouter au PATH** :
   - Extrayez le fichier ZIP
   - Copiez `supabase.exe` dans un dossier (ex: `C:\Tools\supabase\`)
   - Ajoutez ce dossier à votre PATH Windows :
     - Ouvrez "Variables d'environnement"
     - Ajoutez `C:\Tools\supabase\` à la variable `Path`

3. **Vérifier** :

```powershell
supabase --version
```

### Option 3 : Utiliser npx (Sans installation globale)

Vous pouvez utiliser Supabase CLI sans l'installer globalement :

```powershell
npx supabase@latest functions deploy google-sheets
```

Mais vous devrez toujours être connecté :

```powershell
npx supabase@latest login
npx supabase@latest link --project-ref pqfatdcrzmvqlolnmxkb
```

## 🚀 Après l'installation

Une fois Supabase CLI installé, suivez ces étapes :

### 1. Se connecter

```powershell
supabase login
```

### 2. Lier votre projet

```powershell
cd "Gestion MCO\gestion-mco"
supabase link --project-ref pqfatdcrzmvqlolnmxkb
```

### 3. Vérifier les secrets

```powershell
supabase secrets list
```

### 4. Déployer la fonction

```powershell
supabase functions deploy google-sheets
```

## 📝 Note

Si vous utilisez `npx`, remplacez `supabase` par `npx supabase@latest` dans toutes les commandes.
