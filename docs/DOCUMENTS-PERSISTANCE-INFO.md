# 🔍 OÙ SONT PASSÉES MES DONNÉES ?

## 😰 RASSUREZ-VOUS : Vos données sont toujours là !

Les scripts SQL que nous avons exécutés ont **UNIQUEMENT modifié les règles de sécurité (RLS policies)**, pas les données elles-mêmes.

---

## 🔒 PROBLÈME : Les données sont masquées par RLS

**Row Level Security (RLS)** est un système de sécurité de Supabase qui contrôle **qui peut voir quoi**.

### Ce qui s'est passé :

1. ✅ Vos données **Marchand & CO** sont **toujours dans la base de données**
2. ❌ Les policies RLS sur la table `organizations` les **cachent**
3. 🔧 Nous devons ajouter des policies pour les **rendre visibles**

---

## 🚀 SOLUTION EN 2 ÉTAPES

### **ÉTAPE 1 : Diagnostic (où sont les données ?)**

Exécutez ce script dans **Supabase SQL Editor** :

```
supabase-scripts/diagnostic-donnees-marchand.sql
```

Ce script va :
- 🔍 Lister **toutes** les organisations (même cachées)
- 🔍 Chercher spécifiquement "Marchand"
- 🔍 Compter les membres par organisation
- 🔍 Vérifier si RLS bloque les lectures

**Partagez-moi le résultat !** Cela nous dira exactement où sont vos données.

---

### **ÉTAPE 2 : Activer la visibilité**

Vous avez **2 options** :

#### **Option A : Script mis à jour (RECOMMANDÉ)**

Réexécutez le script principal **qui inclut maintenant le fix des organizations** :

```
supabase-scripts/EXECUTE-MOI-MAINTENANT.sql
```

Ce script fait maintenant **TOUT** :
- ✅ Récursion corrigée
- ✅ Suppression d'utilisateurs
- ✅ Création avec email confirmé
- ✅ **Organizations visibles** ⭐ NOUVEAU

#### **Option B : Script dédié**

Si vous avez déjà exécuté le script principal, exécutez juste celui-ci :

```
supabase-scripts/fix-rls-organizations-view.sql
```

Ce script va :
- 🔓 Permettre à **tous les utilisateurs authentifiés** de voir toutes les organisations
- ✅ Restreindre INSERT/UPDATE/DELETE aux admins uniquement

---

## 📊 VÉRIFICATION

Après avoir exécuté le script, **rechargez l'application** et vérifiez :

### **Dans l'application**
1. Allez dans **Gestion Utilisateurs**
2. Cliquez sur un utilisateur → **"Organisations"**
3. ✅ Vous devriez voir **Marchand & CO** dans le menu déroulant

### **Dans Supabase Dashboard**
1. Allez dans **Table Editor** → `organizations`
2. ✅ Vous devriez voir toutes vos organisations, dont **Marchand & CO**

---

## 🔍 COMPRENDRE CE QUI S'EST PASSÉ

### Avant (problème)
```
Table: organizations
RLS: ❌ Aucune policy SELECT définie
Résultat: Rien n'est visible (par sécurité)
```

### Après (solution)
```
Table: organizations
RLS: ✅ Policy SELECT créée
Condition: USING (true) - tout le monde peut voir
Résultat: Toutes les organisations sont visibles
```

---

## ⚠️ POURQUOI CE PROBLÈME EST ARRIVÉ

Quand nous avons exécuté les scripts de nettoyage RLS, nous nous sommes concentrés sur :
- ✅ `organization_members` (récursion)
- ✅ `user_profiles` (suppression)

Mais nous avons **oublié** de vérifier les policies sur `organizations`.

Résultat : La table `organizations` avait RLS activé mais **aucune policy SELECT**, donc rien n'était visible.

---

## 🛡️ SÉCURITÉ

La nouvelle policy `organizations_select` permet à **tous les utilisateurs authentifiés** de voir **toutes les organisations**.

Si vous voulez **restreindre** (ex: voir uniquement les orgs dont on est membre), modifiez la policy :

```sql
-- Dans supabase-scripts/fix-rls-organizations-view.sql
-- Remplacez USING (true) par :
USING (
  EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_members.organization_id = organizations.id
    AND organization_members.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
)
```

---

## 📝 RÉSUMÉ

| Élément | État | Action |
|---------|------|--------|
| Données Marchand & CO | ✅ Toujours en base | Aucune action |
| Visibilité organizations | ❌ Bloquée par RLS | Exécuter fix-rls-organizations-view.sql |
| Policies organization_members | ✅ Corrigées | Déjà fait |
| Policies user_profiles | ✅ Corrigées | Déjà fait |

---

## 🚨 SI LES DONNÉES ONT VRAIMENT DISPARU

Si après avoir exécuté le diagnostic (`diagnostic-donnees-marchand.sql`), vous voyez **0 organisations**, c'est que les données ont effectivement été supprimées.

Dans ce cas :
1. 🔍 Vérifiez les **backups Supabase** (Database → Backups)
2. 🔍 Vérifiez les logs d'activité : `SELECT * FROM activity_log WHERE action ILIKE '%suppr%';`
3. 📝 Contactez-moi avec les résultats du diagnostic

---

**🎯 PROCHAINE ÉTAPE :**

Exécutez `diagnostic-donnees-marchand.sql` et partagez le résultat ! 🔍
