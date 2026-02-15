# Vercel : Root Directory, sous-modules et timeout de build

## Build Failed (timed out) après 45 min

**Cause** : Le build part de la **racine** du dépôt. Le script fait `cd "Gestion MCO/gestion-mco" && npm run build` alors que les dépendances ne sont installées qu’à la racine. Résultat : échecs, réessais, timeout. Si `Gestion MCO/gestion-mco` est un **sous-module Git**, "Failed to fetch one or more git submodules" peut laisser ce dossier vide au clone.

**À faire dans le Dashboard Vercel** :
1. **Settings** → **General** → **Root Directory** : `Gestion MCO/gestion-mco` → **Save**
2. **Settings** → **Git** : activer **Include Git Submodules** (si le message submodule apparaît)
3. (Optionnel) **Enable Enhanced Builds** pour réduire le temps de build
4. **Redeploy** (sans cache)

---

## Erreur "Root Directory does not exist"

## Erreur
`The specified Root Directory "Gestion MCO/gestion-mco" does not exist. Please update your Project Settings.`

## Cause
Le dépôt Git connecté à Vercel n’a pas le dossier `Gestion MCO/gestion-mco` à la racine. Soit la structure du repo est différente, soit le projet Vercel pointe vers un repo dont la racine est déjà l’app.

---

## Solution 1 : Le repo contient tout (racine = "Figma et TRAE" ou équivalent)

Si sur **GitHub** vous voyez à la racine un dossier **`Gestion MCO`** (avec un sous-dossier `gestion-mco`) :

- Gardez **Root Directory** = `Gestion MCO/gestion-mco`
- Vérifiez que ce chemin existe bien sur la **branche déployée** (ex. `main`) et que les derniers changements sont poussés
- Vérifiez la **casse exacte** sur GitHub (sensible à la casse sur Linux) : `Gestion MCO` et `gestion-mco`

---

## Solution 2 : Le repo = uniquement l’app (racine = contenu de gestion-mco)

Si le dépôt connecté à Vercel a **à la racine** directement les fichiers de l’app (`package.json`, `vite.config.ts`, `src/`, etc.) **sans** dossier `Gestion MCO` :

1. Dans Vercel → **Settings** → **Build and Deployment**
2. **Root Directory** : **vider le champ** (le laisser vide)
3. **Save**
4. **Deployments** → **Redeploy** (sans utiliser le cache)

Dans ce cas, la racine du repo est déjà le bon répertoire de build.

---

## Vérifier la structure sur GitHub

1. Ouvrez le dépôt connecté au projet Vercel (Settings → Git).
2. Regardez la racine du repo (branche `main` ou celle déployée) :
   - Vous voyez un dossier **`Gestion MCO`** → utilisez **Solution 1** avec `Gestion MCO/gestion-mco`.
   - Vous voyez directement **`package.json`**, **`vite.config.ts`**, **`src/`** → utilisez **Solution 2** (Root Directory vide).
