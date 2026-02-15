# 🔧 Guide de dépannage - Supabase

## ⚠️ Erreur : "infinite recursion detected in policy"

### Symptômes
```
Error fetching user profile: {
  "code": "42P17",
  "message": "infinite recursion detected in policy for relation \"organization_members\""
}
```

### Cause
Les politiques RLS (Row Level Security) sur la table `organization_members` créent une boucle infinie en interrogeant la même table qu'elles protègent.

### Solution ✅

**1. Ouvrez Supabase Dashboard**
- Allez sur [https://supabase.com/dashboard](https://supabase.com/dashboard)
- Sélectionnez votre projet

**2. Ouvrez l'éditeur SQL**
- Menu de gauche → **SQL Editor**
- Cliquez sur **New query**

**3. Exécutez le script de correction**
- Ouvrez le fichier `/fix-rls-policies.sql`
- Copiez TOUT le contenu
- Collez dans l'éditeur SQL
- Cliquez sur **Run**

**4. Rechargez l'application**
- Dans votre navigateur, appuyez sur **Ctrl+Shift+R** (Windows/Linux) ou **Cmd+Shift+R** (Mac)
- Ou videz le cache et rechargez

**5. Reconnectez-vous**
- Utilisez vos identifiants
- Tout devrait fonctionner maintenant !

---

## 🐛 Autres problèmes courants

### Problème : "relation does not exist"

**Erreur complète :**
```
relation "user_profiles" does not exist
relation "organizations" does not exist
```

**Cause :** Les tables n'ont pas été créées.

**Solution :**
1. Exécutez le script `/setup-supabase-phase1.sql` dans l'éditeur SQL
2. Vérifiez que toutes les tables sont créées dans **Table Editor**

---

### Problème : "Invalid login credentials"

**Cause :** L'email n'a pas été confirmé ou les identifiants sont incorrects.

**Solution :**
1. Allez dans **Authentication** → **Users**
2. Vérifiez que votre utilisateur existe
3. Si vous venez de le créer, assurez-vous d'avoir coché **"Auto Confirm User"**
4. Sinon, supprimez l'utilisateur et recréez-le avec cette option cochée

---

### Problème : "Failed to fetch" ou "Network error"

**Cause :** Problème de connexion à Supabase.

**Solution :**
1. Vérifiez que votre projet Supabase est actif (pas en pause)
2. Vérifiez votre connexion internet
3. Dans Supabase Dashboard, allez dans **Project Settings** → **API**
4. Vérifiez que les URLs sont correctes
5. Redémarrez votre application

---

### Problème : Page blanche après login

**Cause :** Erreur JavaScript non capturée.

**Solution :**
1. Ouvrez la console du navigateur (**F12**)
2. Regardez l'onglet **Console** pour voir les erreurs
3. Notez l'erreur complète
4. Vérifiez que toutes les tables existent dans Supabase
5. Si l'erreur persiste, partagez le message d'erreur complet

---

### Problème : "User already registered"

**Cause :** Vous essayez de créer un utilisateur qui existe déjà.

**Solution :**
1. Allez dans **Authentication** → **Users**
2. Trouvez l'utilisateur existant
3. Soit vous supprimez l'ancien utilisateur
4. Soit vous utilisez cet email pour vous connecter

---

### Problème : Les organisations ne s'affichent pas

**Cause :** Problème avec les politiques RLS ou les données.

**Solution :**
1. Vérifiez dans **Table Editor** → **organizations** qu'il y a bien des données
2. Vérifiez dans **organization_members** que vous êtes bien membre
3. Exécutez le script `/fix-rls-policies.sql`
4. Ouvrez la console du navigateur pour voir les erreurs détaillées

---

### Problème : "permission denied for table"

**Cause :** Les politiques RLS bloquent l'accès.

**Solution :**
1. Exécutez le script `/fix-rls-policies.sql`
2. Vérifiez que vous êtes bien connecté (vérifiez `auth.uid()`)
3. Dans Supabase, allez dans **Authentication** → vérifiez votre session

---

## 🔍 Comment déboguer efficacement

### 1. Vérifiez la console du navigateur
```
F12 → Onglet Console
```
Toutes les erreurs s'affichent ici avec des détails.

### 2. Vérifiez les données dans Supabase
```
Supabase Dashboard → Table Editor
```
Vous pouvez voir directement les données comme dans Excel.

### 3. Vérifiez l'authentification
```
Supabase Dashboard → Authentication → Users
```
Assurez-vous que votre utilisateur existe et est confirmé.

### 4. Testez les requêtes SQL manuellement
```
Supabase Dashboard → SQL Editor
```
Testez vos requêtes directement pour voir ce qui fonctionne.

### Exemple de test :
```sql
-- Vérifier votre profil utilisateur
SELECT * FROM user_profiles;

-- Vérifier vos organisations
SELECT * FROM organizations;

-- Vérifier vos appartenances
SELECT * FROM organization_members;

-- Vérifier l'utilisateur actuel
SELECT auth.uid();
```

---

## 📝 Commandes utiles

### Réinitialiser complètement la base de données

⚠️ **ATTENTION : Cela supprime TOUTES vos données !**

```sql
-- Supprimer toutes les tables
DROP TABLE IF EXISTS activity_history CASCADE;
DROP TABLE IF EXISTS organization_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- Puis réexécuter setup-supabase-phase1.sql
```

### Supprimer un utilisateur spécifique
```sql
-- Remplacez 'email@example.com' par l'email réel
DELETE FROM auth.users WHERE email = 'email@example.com';
```

### Vérifier les politiques RLS
```sql
-- Voir toutes les politiques sur organization_members
SELECT * FROM pg_policies WHERE tablename = 'organization_members';
```

---

## 📞 Besoin d'aide ?

Si aucune de ces solutions ne fonctionne :

1. **Notez l'erreur exacte** (copiez le message complet de la console)
2. **Prenez une capture d'écran** si possible
3. **Vérifiez que vous avez bien suivi toutes les étapes** dans `/INSTALLATION.md`
4. **Contactez-moi** avec tous ces détails

---

## ✅ Checklist de vérification rapide

Avant de demander de l'aide, vérifiez :

- [ ] Le script SQL a bien été exécuté sans erreur
- [ ] Les 4 tables existent dans Table Editor
- [ ] Un utilisateur existe dans Authentication → Users
- [ ] L'utilisateur a "Email Confirmed" = true
- [ ] Le script `/fix-rls-policies.sql` a été exécuté
- [ ] Le cache du navigateur a été vidé (Ctrl+Shift+R)
- [ ] La console du navigateur (F12) affiche les erreurs détaillées
- [ ] Le projet Supabase n'est pas en pause

---

**La plupart des problèmes sont résolus en exécutant `/fix-rls-policies.sql` ! 🎉**
