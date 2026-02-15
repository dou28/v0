# ⚡ COMMANDES RAPIDES - Copier-Coller

## 🚨 Pour corriger "infinite recursion" MAINTENANT

### 1️⃣ Ouvrir Supabase
```
https://supabase.com/dashboard
→ Sélectionnez votre projet
→ SQL Editor (menu de gauche)
→ New query
```

### 2️⃣ Copier-coller ce fichier dans l'éditeur
```
/fix-rls-NOW.sql
```
**⭐ Copiez TOUT le contenu et collez dans Supabase SQL Editor**

### 3️⃣ Cliquer sur "Run"
Attendez le message :
```
✅ CORRECTION APPLIQUÉE AVEC SUCCÈS !
```

### 4️⃣ Recharger l'application
Dans votre navigateur :
- **Windows/Linux** : `Ctrl + Shift + R`
- **Mac** : `Cmd + Shift + R`

### 5️⃣ Reconnectez-vous
C'est tout ! ✅

---

## 🆘 Si ça ne marche TOUJOURS pas

### Plan B : Réinitialisation complète

**⚠️ ATTENTION : Supprime toutes vos données !**

Copiez-collez dans Supabase SQL Editor :

```sql
-- Supprimer toutes les tables
DROP TABLE IF EXISTS activity_history CASCADE;
DROP TABLE IF EXISTS organization_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- Supprimer toutes les fonctions
DROP FUNCTION IF EXISTS user_is_org_member CASCADE;
DROP FUNCTION IF EXISTS user_is_org_admin CASCADE;
DROP FUNCTION IF EXISTS get_user_org_ids CASCADE;
DROP FUNCTION IF EXISTS is_organization_member CASCADE;
DROP FUNCTION IF EXISTS is_organization_admin CASCADE;
DROP FUNCTION IF EXISTS is_organization_creator CASCADE;
DROP FUNCTION IF EXISTS get_user_organizations CASCADE;
DROP FUNCTION IF EXISTS get_user_role CASCADE;
DROP FUNCTION IF EXISTS create_user_profile CASCADE;
DROP FUNCTION IF EXISTS create_organization_creator CASCADE;
DROP FUNCTION IF EXISTS update_updated_at CASCADE;
```

Puis exécutez le fichier `/setup-supabase-complete.sql`

---

## 🔍 Vérifications rapides

### Voir les erreurs dans le navigateur
```
Appuyez sur F12
→ Onglet "Console"
→ Regardez les erreurs en rouge
```

### Voir les tables dans Supabase
```
Supabase Dashboard
→ Table Editor (menu de gauche)
→ Vérifiez que vous avez 4 tables :
   - user_profiles
   - organizations
   - organization_members
   - activity_history
```

### Voir les utilisateurs
```
Supabase Dashboard
→ Authentication (menu de gauche)
→ Users
→ Vérifiez que votre utilisateur existe
→ Email Confirmed doit être ✅ true
```

---

## 📋 Checklist ultra-rapide

- [ ] J'ai ouvert Supabase SQL Editor
- [ ] J'ai copié `/fix-rls-NOW.sql`
- [ ] J'ai cliqué sur "Run"
- [ ] J'ai vu le message de succès ✅
- [ ] J'ai rechargé avec Ctrl+Shift+R
- [ ] Je me suis reconnecté
- [ ] L'erreur a disparu ✅

---

## 🎯 Fichiers à utiliser

| Problème | Fichier à exécuter |
|----------|-------------------|
| Erreur "infinite recursion" | `/fix-rls-NOW.sql` ⭐ |
| Première installation | `/setup-supabase-complete.sql` |
| Tout réinitialiser | Code SQL ci-dessus + setup-supabase-complete.sql |

---

## 💡 Commandes utiles SQL

### Voir toutes les politiques RLS
```sql
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename;
```

### Voir toutes les fonctions
```sql
SELECT proname 
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
ORDER BY proname;
```

### Tester l'authentification
```sql
SELECT auth.uid();
-- Devrait retourner votre UUID utilisateur
```

### Voir vos organisations
```sql
SELECT * FROM organizations;
```

### Voir vos appartenances
```sql
SELECT * FROM organization_members WHERE user_id = auth.uid();
```

---

**EXÉCUTEZ `/fix-rls-NOW.sql` ET C'EST RÉGLÉ ! ⚡**
