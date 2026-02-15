# 🗄️ Scripts Supabase - Gestion MCO

Ce dossier contient tous les scripts SQL pour la configuration et la maintenance de la base de données Supabase.

## 📋 Index des Scripts

### ⚙️ Configuration Initiale
- **[setup-supabase-complete.sql](./setup-supabase-complete.sql)** - Configuration complète Supabase
- **[setup-supabase-phase1.sql](./setup-supabase-phase1.sql)** - Configuration phase 1

### 🔐 Gestion des Profils et Accès
- **[fix-profile-insert-policy.sql](./fix-profile-insert-policy.sql)** - Fix politique insertion profils
- **[fix-user-profile.sql](./fix-user-profile.sql)** - Correction profils utilisateurs
- **[fix-user-profile-complete.sql](./fix-user-profile-complete.sql)** - Correction complète profils
- **[create-missing-profiles-now.sql](./create-missing-profiles-now.sql)** - Créer profils manquants

### 🔒 RLS (Row Level Security)
- **[fix-rls-policies.sql](./fix-rls-policies.sql)** - Correction policies RLS
- **[fix-rls-NOW.sql](./fix-rls-NOW.sql)** - Fix RLS urgent
- **[check-rls-policies.sql](./check-rls-policies.sql)** - Vérifier policies RLS
- **[disable-rls-dev-mode.sql](./disable-rls-dev-mode.sql)** - Désactiver RLS en dev

### 👤 Gestion Admin
- **[make-me-admin.sql](./make-me-admin.sql)** - Se donner les droits admin
- **[force-admin-now.sql](./force-admin-now.sql)** - Forcer admin immédiatement
- **[check-my-admin-status.sql](./check-my-admin-status.sql)** - Vérifier statut admin
- **[debug-admin-access.sql](./debug-admin-access.sql)** - Déboguer accès admin

### 🏢 Organisations
- **[create-test-organization.sql](./create-test-organization.sql)** - Créer organisation de test
- **[fix-no-organizations.sql](./fix-no-organizations.sql)** - Fix absence d'organisations

### 🔧 Corrections de Bugs
- **[fix-all-errors.sql](./fix-all-errors.sql)** - Corriger toutes les erreurs
- **[fix-infinite-recursion.sql](./fix-infinite-recursion.sql)** - Fix récursion infinie
- **[fix-recursion-final.sql](./fix-recursion-final.sql)** - Fix récursion final
- **[fix-ambiguous-user-id.sql](./fix-ambiguous-user-id.sql)** - Fix user_id ambigu

### 🎨 Personnalisation
- **[add-theme-column.sql](./add-theme-column.sql)** - Ajouter colonne thème

### 🔍 Diagnostic et Vérification
- **[diagnose-current-state.sql](./diagnose-current-state.sql)** - Diagnostiquer l'état actuel
- **[verify-fix.sql](./verify-fix.sql)** - Vérifier les corrections
- **[verify-users-setup.sql](./verify-users-setup.sql)** - Vérifier setup utilisateurs

---

## 📊 Statistiques

- **Total de scripts SQL :** 24 fichiers
- **Dernière mise à jour :** 09/01/2026
- **Organisation :** Déplacé depuis `/src` vers `/supabase-scripts` lors du nettoyage du projet

---

## 🚀 Comment Utiliser

### Exécuter un script dans Supabase

1. Ouvrez votre projet Supabase
2. Allez dans **SQL Editor**
3. Créez une nouvelle query
4. Copiez le contenu du script
5. Exécutez avec **Run** (ou Ctrl+Enter)

### Ordre d'Exécution Recommandé (Nouveau Projet)

Pour un nouveau projet, exécutez dans cet ordre :

```sql
1. setup-supabase-complete.sql     -- Configuration de base
2. fix-rls-policies.sql            -- Politiques de sécurité
3. create-missing-profiles-now.sql -- Profils utilisateurs
4. make-me-admin.sql               -- Droits admin (remplacer l'email)
5. verify-users-setup.sql          -- Vérification
```

### Scripts de Maintenance

Pour corriger des problèmes existants :

| Problème | Script à Utiliser |
|----------|------------------|
| Erreurs 401 JWT | `fix-user-profile-complete.sql` |
| Pas d'organisations | `fix-no-organizations.sql` |
| RLS bloque tout | `fix-rls-NOW.sql` |
| Récursion infinie | `fix-recursion-final.sql` |
| Besoin droits admin | `force-admin-now.sql` |

---

## ⚠️ Important

### Avant d'Exécuter un Script

1. **Faites un backup** de votre base de données
2. **Lisez le script** pour comprendre ce qu'il fait
3. **Remplacez les valeurs** (emails, IDs, etc.) si nécessaire
4. **Testez en dev** avant de passer en production

### Variables à Remplacer

Beaucoup de scripts contiennent des placeholders :

```sql
-- Remplacer :
'votre-email@example.com'  → Votre vrai email
'00000000-0000-0000-0000-000000000000'  → UUID réel
```

### Scripts Dangereux ⚠️

Ces scripts modifient les données de manière importante :

- `disable-rls-dev-mode.sql` - Désactive la sécurité (DEV ONLY!)
- `fix-all-errors.sql` - Modifie plusieurs tables
- `force-admin-now.sql` - Modifie les rôles

---

## 🔗 Ressources

- [Documentation Supabase SQL](https://supabase.com/docs/guides/database)
- [RLS Policies Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Documentation du projet](../docs/README.md)

---

## 💡 Note

Ces scripts ont été générés pendant le développement et le débogage du projet. Certains peuvent être redondants ou contenir des corrections pour des problèmes spécifiques qui ne sont plus d'actualité. Utilisez avec précaution.
