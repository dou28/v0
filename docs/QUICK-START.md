# 🚀 QUICK START - 5 minutes pour tout installer !

## 📋 Checklist ultra-rapide

### ✅ Étape 1 : Installer la base de données (2 min)

1. Ouvrez [Supabase Dashboard](https://supabase.com/dashboard) → **SQL Editor**
2. Copiez TOUT le contenu de **`/setup-supabase-complete.sql`** ⭐ (fichier recommandé !)
3. Collez et cliquez **"Run"**
4. Attendez le message de succès ✅

> 💡 **Astuce :** Utilisez `setup-supabase-complete.sql` qui inclut DÉJÀ la correction de récursion !

---

### ✅ Étape 2 : Créer votre compte (1 min)

1. Dans Supabase : **Authentication** → **Users** → **Add user**
2. Entrez votre email et mot de passe
3. ⚠️ **IMPORTANT :** Cochez **"Auto Confirm User"** ✅
4. Cliquez **"Create user"**

---

### ✅ Étape 3 : Tester (2 min)

1. Lancez l'app : `npm run dev`
2. Connectez-vous avec vos identifiants
3. Créez une entreprise
4. 🎉 Ça marche !

---

## 🐛 Si vous avez une erreur "infinite recursion"

**C'est que vous avez utilisé `/setup-supabase-phase1.sql` au lieu de `/setup-supabase-complete.sql`**

**Solution rapide :**
1. Ouvrez **SQL Editor** dans Supabase
2. Copiez `/fix-rls-policies.sql`
3. Exécutez-le
4. Rechargez l'app (Ctrl+Shift+R)

---

## 📚 Documentation complète

| Fichier | Description |
|---------|-------------|
| `/INSTALLATION.md` | Guide détaillé avec explications |
| `/TROUBLESHOOTING.md` | Solutions aux problèmes courants |
| `/setup-supabase-complete.sql` | ⭐ **Script tout-en-un (RECOMMANDÉ)** |
| `/fix-rls-policies.sql` | Correction si erreur de récursion |
| `/README.md` | Documentation technique complète |

---

## 🎯 Fichiers importants

### Pour installer :
- ✅ **`/setup-supabase-complete.sql`** ← Utilisez celui-ci !

### Pour réparer :
- 🔧 `/fix-rls-policies.sql` ← Si erreur de récursion

### Pour comprendre :
- 📖 `/INSTALLATION.md` ← Guide complet
- 🐛 `/TROUBLESHOOTING.md` ← Si problème

---

## ✨ Ce qui fonctionne après installation

- ✅ Authentification réelle (login/logout)
- ✅ Session persistante
- ✅ Création/modification/suppression d'entreprises
- ✅ Système de rôles (creator/admin/member)
- ✅ Temps réel (changements instantanés)
- ✅ Sécurité RLS complète

---

## 🚀 Après l'installation

**Phase 1 : TERMINÉ ! ✅**

**Phase 2 (prochaine étape) :**
- Véhicules avec Supabase
- Chauffeurs avec Supabase
- Et plus encore...

---

**C'est tout ! En 5 minutes vous avez une vraie base de données connectée ! 🎉**
