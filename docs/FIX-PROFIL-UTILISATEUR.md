# 🔧 FIX: Profil utilisateur manquant

## 🚨 Erreur actuelle

```
Error fetching user profile: {
  "code": "PGRST116",
  "details": "The result contains 0 rows",
  "message": "Cannot coerce the result to a single JSON object"
}
```

## 📝 Qu'est-ce qui s'est passé ?

Votre utilisateur existe dans `auth.users`, mais son profil n'a pas été créé dans `user_profiles`.

Cela arrive quand :
- Le trigger de création automatique ne s'est pas déclenché
- L'utilisateur a été créé avant l'installation du trigger
- Il y a eu un problème lors de la création

## ⚡ SOLUTION IMMÉDIATE (2 minutes)

### Étape 1 : Exécuter le script de correction

1. **Ouvrez Supabase Dashboard**
   - https://supabase.com/dashboard
   - Sélectionnez votre projet
   - Cliquez sur **SQL Editor**

2. **Copiez le script**
   - Ouvrez le fichier **`/fix-user-profile-complete.sql`**
   - Copiez TOUT le contenu (Ctrl+A + Ctrl+C)

3. **Exécutez**
   - Collez dans SQL Editor (Ctrl+V)
   - Cliquez sur **"Run"**
   - Attendez le message de succès ✅

### Étape 2 : Recharger l'application

1. Dans votre navigateur : **Ctrl+Shift+R** (ou Cmd+Shift+R sur Mac)
2. Reconnectez-vous
3. ✅ **L'erreur devrait avoir disparu !**

---

## 🔍 Ce que fait le script

### 1. Crée les profils manquants
```sql
INSERT INTO user_profiles (id, name, ...)
FROM auth.users
WHERE profil n'existe pas
```

### 2. Ajoute la permission INSERT
```sql
-- Permet aux utilisateurs de créer leur propre profil
CREATE POLICY "Users can insert their own profile"
```

### 3. Répare le trigger
```sql
-- S'assure que les nouveaux utilisateurs auront automatiquement un profil
CREATE TRIGGER on_auth_user_created
```

---

## ✅ Vérification

Après avoir exécuté le script, vous devriez voir :

```
✅ FIX PROFILS UTILISATEURS TERMINÉ !

📊 STATISTIQUES :
   • Utilisateurs totaux : 1
   • Profils créés : 1
   • Profils manquants : 0

🔧 CONFIGURATION :
   • Trigger auto-création : ✅ Actif
   • Politique INSERT : ✅ Activée

✅ TOUT EST PARFAIT !
```

---

## 🎯 Que faire si ça ne marche pas

### Option 1 : Vérifier dans Supabase

1. Allez dans **Table Editor** → **user_profiles**
2. Vérifiez que votre profil existe
3. Si non, exécutez à nouveau le script

### Option 2 : Vérifier les permissions

```sql
-- Dans SQL Editor, vérifiez les politiques
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'user_profiles';
```

Vous devriez voir :
- ✅ Users can view their own profile (SELECT)
- ✅ Users can view organization members profiles (SELECT)
- ✅ Users can update their own profile (UPDATE)
- ✅ **Users can insert their own profile (INSERT)** ← Important !

### Option 3 : Création manuelle

Si le script ne fonctionne pas, créez manuellement :

```sql
-- Remplacez les valeurs par les vôtres
INSERT INTO public.user_profiles (id, name, is_online)
VALUES (
  'votre-user-id-ici'::uuid,  -- Voir dans auth.users
  'Votre Nom',
  false
);
```

Pour trouver votre ID :
```sql
SELECT id, email FROM auth.users;
```

---

## 🔄 Double correction

Le problème est maintenant corrigé de **2 façons** :

### 1. Correction SQL (immédiate)
Le script crée tous les profils manquants.

### 2. Correction Frontend (automatique)
Le code a été modifié pour créer automatiquement le profil s'il est manquant.

Dans `/hooks/useAuth.ts` :
```typescript
if (error.code === 'PGRST116') {
  // Profil manquant → le créer automatiquement
  await createMissingProfile(userId);
}
```

---

## 📊 Vérifications post-installation

### Vérifier dans Supabase

1. **Table Editor** → **user_profiles**
   - Vous devriez voir votre profil
   - Colonnes : id, name, is_online, last_seen, etc.

2. **Table Editor** → **auth.users** (dans le schéma auth)
   - Vous devriez voir votre utilisateur
   - Email Confirmed = true ✅

### Vérifier dans la console

1. Ouvrez la console du navigateur (F12)
2. Rechargez la page
3. Vous ne devriez PLUS voir l'erreur "PGRST116"
4. Vous devriez voir : "User profile created successfully" OU pas d'erreur du tout

---

## 💡 Pourquoi cette erreur ?

### Cause racine
Le trigger `on_auth_user_created` ne s'est pas déclenché lors de la création de l'utilisateur.

### Pourquoi ?
- L'utilisateur a été créé **avant** l'installation du trigger
- Le trigger avait une erreur
- Problème de permissions

### Solution définitive
- Le script crée les profils manquants
- Le trigger est réparé pour les nouveaux utilisateurs
- Le frontend crée automatiquement le profil si manquant

---

## ✅ Checklist

- [ ] J'ai exécuté `/fix-user-profile-complete.sql` dans Supabase
- [ ] J'ai vu le message "✅ FIX PROFILS UTILISATEURS TERMINÉ !"
- [ ] Profils manquants = 0
- [ ] Trigger auto-création = ✅ Actif
- [ ] Politique INSERT = ✅ Activée
- [ ] J'ai rechargé l'application (Ctrl+Shift+R)
- [ ] Je me suis reconnecté
- [ ] Plus d'erreur "PGRST116" ! ✅

---

## 🚀 Après la correction

Une fois corrigé :
- ✅ Connexion fonctionne
- ✅ Profil utilisateur chargé
- ✅ Page de sélection d'entreprise s'affiche
- ✅ Vous pouvez créer des organisations
- ✅ Prêt pour utiliser l'application !

---

**⚡ EXÉCUTEZ `/fix-user-profile-complete.sql` MAINTENANT ! ⚡**
