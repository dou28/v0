# 🔐 Configuration des Variables d'Environnement

## ✅ Ce qui a été fait

1. ✅ `.gitignore` mis à jour pour ignorer les fichiers `.env`
2. ✅ Client Supabase créé dans `supabaseClient.js` à la racine
3. ⚠️ Fichiers `.env` à créer manuellement (bloqués par sécurité)

---

## 📝 ÉTAPES À SUIVRE

### 1. Créer le fichier `.env.example`

Créez ce fichier dans `Gestion MCO/gestion-mco/.env.example` :

```env
# Configuration Supabase
# Copiez ce fichier en .env et remplacez par vos vraies valeurs

# URL de votre projet Supabase
VITE_SUPABASE_URL=https://votre-project-id.supabase.co

# Clé publique anon de Supabase (safe pour le frontend)
VITE_SUPABASE_ANON_KEY=votre-cle-anon-key-ici

# IMPORTANT : Ne committez JAMAIS le fichier .env avec vos vraies clés !
```

### 2. Créer le fichier `.env`

Créez ce fichier dans `Gestion MCO/gestion-mco/.env` :

```env
# Configuration Supabase
# ⚠️ CE FICHIER NE DOIT JAMAIS ÊTRE COMMITÉ SUR GIT

# URL de votre projet Supabase
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co

# Clé publique anon de Supabase
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNzM2OTcsImV4cCI6MjA4Mjk0OTY5N30.IE2tKnJ9PJLXY60BuRL59uuMwyaesY2SQbE_2oGC2gg
```

### 3. Mettre à jour `src/utils/supabase/info.tsx`

Remplacez tout le contenu par :

```typescript
/* Configuration Supabase - Utilise les variables d'environnement */

// Récupération des variables d'environnement
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Vérification que les variables sont définies
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '⚠️ Variables d\'environnement Supabase manquantes!\n' +
    'Assurez-vous que VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont définies dans votre fichier .env'
  );
}

// Extraction du projectId depuis l'URL
export const projectId = supabaseUrl.replace('https://', '').replace('.supabase.co', '');
export const publicAnonKey = supabaseAnonKey;
```

---

## 🧪 Vérification

### 1. Redémarrer le serveur de développement

```bash
cd "Gestion MCO/gestion-mco"
npm run dev
```

### 2. Vérifier dans la console

Vous devriez voir :
- ✅ `Client Supabase singleton créé`
- ❌ PLUS d'erreur sur les variables d'environnement

### 3. Si vous voyez une erreur "Variables manquantes"

Vérifiez que :
- Le fichier `.env` existe bien dans `Gestion MCO/gestion-mco/`
- Les variables commencent par `VITE_` (obligatoire pour Vite)
- Le serveur a été redémarré après la création du `.env`

---

## 🎯 Avantages de cette approche

✅ **Sécurité** : Les clés ne sont plus dans le code source
✅ **Flexibilité** : Facile de changer les clés par environnement
✅ **Best Practice** : Standard de l'industrie
✅ **Git-safe** : `.env` est ignoré par Git

---

## 📚 Ressources

- [Documentation Vite - Variables d'environnement](https://vitejs.dev/guide/env-and-mode.html)
- [Documentation Supabase - Client](https://supabase.com/docs/reference/javascript/initializing)

---

**Date de création** : 2026-01-09
**Statut** : ⚠️ Action requise - Créer les fichiers .env manuellement
