# 🚨 CORRECTION URGENTE - Récursion infinie dans les politiques RLS

## ❌ Erreur actuelle

```
"infinite recursion detected in policy for relation organization_members"
```

## 🔍 Explication du problème

Les politiques RLS sur `organization_members` créent une **boucle infinie** :

```sql
-- ❌ PROBLÈME : Cette politique lit organization_members...
CREATE POLICY "Members can view organization members"
  ON organization_members FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members  -- ⚠️ ... pour vérifier l'accès à organization_members !
      WHERE user_id = auth.uid()
    )
  );
```

Quand vous essayez de lire `organization_members`, PostgreSQL vérifie la politique qui... lit `organization_members`, déclenchant à nouveau la politique = **RÉCURSION INFINIE** 💥

---

## ✅ SOLUTION

Utiliser des fonctions **`SECURITY DEFINER`** qui **contournent les RLS**.

---

## 🎯 ACTION IMMÉDIATE

### **ÉTAPE UNIQUE : Exécutez ce script**

**Dans Supabase SQL Editor**, copiez et exécutez :

```sql
-- Copiez TOUT le contenu de /fix-infinite-recursion.sql
```

Ce script va :
1. ✅ Supprimer toutes les politiques RLS problématiques
2. ✅ Créer des fonctions helper `SECURITY DEFINER` (contournent RLS)
3. ✅ Recréer les politiques **SANS récursion**
4. ✅ Vérifier que tout fonctionne

**Résultat attendu** :
```
✅ Toutes les politiques RLS supprimées
✅ Fonctions helper créées (SECURITY DEFINER)
✅ Politiques user_profiles créées
✅ Politiques organizations créées
✅ Politiques organization_members créées (SANS récursion)
✅ Politiques activity_history créées

✅ RÉCURSION CORRIGÉE !
```

---

## 🔧 Ce qui a été changé

### **AVANT (récursion infinie)** :
```sql
CREATE POLICY "Members can view organization members"
  ON organization_members FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members  -- ❌ RÉCURSION !
      WHERE user_id = auth.uid()
    )
  );
```

### **APRÈS (fonctionne)** :
```sql
-- Fonction SECURITY DEFINER (contourne RLS)
CREATE FUNCTION user_organizations(p_user_id UUID)
RETURNS SETOF UUID
SECURITY DEFINER  -- ✅ Ignore les RLS !
AS $$
  SELECT organization_id 
  FROM organization_members
  WHERE user_id = p_user_id;
$$;

-- Politique corrigée
CREATE POLICY "Members can view organization members"
  ON organization_members FOR SELECT
  USING (
    user_id = auth.uid()  -- ✅ Directement
    OR
    organization_id IN (SELECT user_organizations(auth.uid()))  -- ✅ Pas de récursion !
  );
```

---

## 📋 APRÈS L'EXÉCUTION

### **Testez immédiatement** :

1. **Rechargez votre application** (Ctrl+Shift+R)
2. **Connectez-vous**
3. L'erreur devrait disparaître ! ✅

---

## 🎯 PROCHAINE ÉTAPE

Une fois la récursion corrigée, créez une organisation :

```sql
-- Exécutez /create-test-organization.sql
```

---

## 🔍 VÉRIFICATION

Dans la console (F12), vous ne devriez **PLUS** voir :
```
❌ Error fetching organizations: infinite recursion...
```

Vous devriez voir :
```
✅ Organizations loaded: Array(1)
✅ Has admin role? true
```

---

## 📚 Fichiers

- **`/fix-infinite-recursion.sql`** ← **EXÉCUTEZ CELUI-CI MAINTENANT** 🔥
- `/create-test-organization.sql` ← Puis celui-ci
- `/setup-supabase-phase1.sql` ← Déjà mis à jour (pour référence)

---

## ⚡ RÉSUMÉ ULTRA-RAPIDE

```bash
1. Ouvrez Supabase SQL Editor
2. Copiez /fix-infinite-recursion.sql
3. Collez
4. Run ▶️
5. Vérifiez "✅ RÉCURSION CORRIGÉE !"
6. Rechargez l'application (Ctrl+Shift+R)
7. Reconnectez-vous
```

**L'erreur devrait disparaître immédiatement !** 🚀
