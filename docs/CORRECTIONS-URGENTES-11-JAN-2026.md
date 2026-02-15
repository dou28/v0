# 🚨 CORRECTIONS URGENTES - 11 JANVIER 2026

## ❌ PROBLÈMES IDENTIFIÉS

### 1. **Suppression d'utilisateur incomplète**
- ❌ Seul le profil était supprimé, pas le compte auth Supabase
- ❌ L'utilisateur restait visible dans Supabase Auth
- ❌ Les memberships aux organisations n'étaient pas supprimés

### 2. **Récursion infinie sur `organization_members`**
- ❌ Erreur : `infinite recursion detected in policy for relation "organization_members"`
- ❌ Bloque l'ajout d'utilisateurs aux organisations (erreur 500)
- ❌ Politique RLS qui se référence elle-même

---

## ✅ SOLUTIONS APPLIQUÉES

### 🗑️ **1. Suppression complète d'utilisateur**

#### **Changements SQL** (`fix-complet-suppression-et-recursion.sql`)

1. **Politique DELETE sur `user_profiles`**
   ```sql
   CREATE POLICY "Admins can delete user profiles"
   ON user_profiles FOR DELETE
   USING (admin check);
   ```

2. **CASCADE DELETE automatique**
   ```sql
   ALTER TABLE organization_members
   ADD CONSTRAINT ... ON DELETE CASCADE;
   ```
   → Quand un profil est supprimé, ses memberships le sont aussi

3. **Fonction serveur `delete_user_completely`**
   ```sql
   CREATE FUNCTION delete_user_completely(target_user_id UUID)
   RETURNS JSON
   SECURITY DEFINER -- Bypass RLS pour supprimer auth
   ```
   
   Cette fonction supprime **dans l'ordre** :
   - ✅ Le profil (`user_profiles`)
   - ✅ Les memberships (`organization_members` via CASCADE)
   - ✅ Le compte auth (`auth.users`)

#### **Changements code** (`helpers.ts`)

```typescript
export async function deleteUserProfile(userId: string, userName: string) {
  // Appelle la fonction SQL via RPC
  const { data, error } = await supabase.rpc('delete_user_completely', {
    target_user_id: userId
  });
  
  // Supprime TOUT : auth + profil + memberships
}
```

---

### 🔄 **2. Fix récursion `organization_members`**

#### **Problème**
L'ancienne politique RLS faisait une sous-requête sur `organization_members` pour vérifier si l'utilisateur était admin dans une organisation... ce qui déclenchait à nouveau la politique → **récursion infinie**.

#### **Solution**
Suppression **forcée** de toutes les policies SELECT existantes, puis création d'**une seule** policy simple :

```sql
CREATE POLICY "Allow view organization members simple"
ON organization_members FOR SELECT
USING (
  -- Option 1 : Admin global (vérifie UNIQUEMENT user_profiles)
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : Ses propres memberships (condition directe)
  user_id = auth.uid()
);
```

**Clé** : La vérification admin se fait via `user_profiles`, **pas** via `organization_members`.

---

## 🚀 MARCHE À SUIVRE

### **1. Exécuter le script SQL**

```sql
-- Dans Supabase SQL Editor :
\i supabase-scripts/fix-complet-suppression-et-recursion.sql
```

Ou copiez-collez le contenu du fichier.

### **2. Vérifier les résultats**

Le script affiche automatiquement :
- ✅ Les policies `organization_members` (devrait montrer 1 seule SELECT)
- ✅ Les policies DELETE `user_profiles`
- ✅ La contrainte CASCADE sur `organization_members`

### **3. Tester l'application**

#### **A. Ajout à une organisation**
1. Allez dans **Gestion Utilisateurs**
2. Cliquez sur un utilisateur → **"Organisations"**
3. Sélectionnez une organisation + rôle
4. Cliquez **"Ajouter"**
5. ✅ **ATTENDU** : Pas d'erreur 500, toast vert de succès

#### **B. Suppression d'utilisateur**
1. Allez dans **Gestion Utilisateurs**
2. Cliquez sur l'icône 🗑️ **Supprimer** d'un utilisateur
3. Confirmez la suppression
4. ✅ **ATTENDU** : 
   - Utilisateur disparaît de la liste
   - Plus visible dans Supabase → Authentication → Users
   - Plus visible dans Supabase → Table Editor → user_profiles
   - Ses memberships sont supprimés de `organization_members`

---

## 📊 VÉRIFICATIONS MANUELLES

### **Supabase Dashboard**

1. **Authentication → Users**
   - Supprimez un utilisateur dans l'app
   - Vérifiez qu'il disparaît aussi ici

2. **Table Editor → `user_profiles`**
   - Vérifiez que le profil est supprimé

3. **Table Editor → `organization_members`**
   - Vérifiez que les lignes du `user_id` supprimé ont disparu

4. **SQL Editor → Tester la récursion**
   ```sql
   -- Cette requête NE DOIT PLUS donner d'erreur de récursion
   SELECT * FROM organization_members LIMIT 10;
   ```

---

## 🔍 LOGS À SURVEILLER

### **Console navigateur**

#### **Suppression réussie**
```
🗑️ Suppression complète de l'utilisateur: aa97b25c-...
✅ Utilisateur complètement supprimé (auth + profil + memberships)
```

#### **Ajout organisation réussi**
```
Membres chargés: 2
✅ Utilisateur ajouté à l'organisation
```

#### **Erreur récursion (ne devrait PLUS apparaître)**
```
❌ infinite recursion detected in policy for relation "organization_members"
```

---

## ⚠️ EN CAS D'ERREUR

### **Erreur : "infinite recursion detected"**
→ Le script n'a pas été exécuté ou a échoué.
→ Exécutez manuellement chaque partie du script étape par étape.

### **Erreur : "permission denied for table auth.users"**
→ La fonction `delete_user_completely` n'a pas été créée avec `SECURITY DEFINER`.
→ Vérifiez que le script a été exécuté en entier.

### **Suppression ne fonctionne pas**
→ Vérifiez dans la console :
```javascript
const { data, error } = await supabase.rpc('delete_user_completely', {
  target_user_id: 'xxx'
});
console.log(data, error);
```

---

## ✅ RÉSULTAT FINAL ATTENDU

| Fonctionnalité | Avant | Après |
|---|---|---|
| Supprimer utilisateur | ❌ Reste dans Auth | ✅ Suppression complète |
| Ajouter à organisation | ❌ Erreur 500 récursion | ✅ Fonctionne |
| Memberships orphelins | ❌ Restent après suppression | ✅ Supprimés automatiquement |
| Politique RLS | ❌ Récursive | ✅ Simple et directe |

---

## 📝 FICHIERS MODIFIÉS

- ✅ `supabase-scripts/fix-complet-suppression-et-recursion.sql` (NOUVEAU)
- ✅ `Gestion MCO/gestion-mco/src/utils/supabase/helpers.ts` (fonction `deleteUserProfile`)
- ✅ `docs/CORRECTIONS-URGENTES-11-JAN-2026.md` (ce fichier)

---

**Date :** 11 Janvier 2026  
**Testez et confirmez que tout fonctionne !** 🚀
