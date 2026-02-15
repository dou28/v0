# 🔍 RÉCUPÉRATION COMPLÈTE DE VOS DONNÉES

## 📦 CE QUE VOUS AVIEZ

D'après vos informations :
- 🏢 **1 Organisation** : Marchand & CO
- 🚗 **1 Véhicule**
- 👤 **1 Chauffeur**
- 👥 **Utilisateurs** (au moins vous)

---

## 🚨 POURQUOI VOUS NE LES VOYEZ PLUS

Les scripts RLS que nous avons exécutés ont configuré les **règles de sécurité** sur certaines tables mais **pas toutes**.

**Résultat** : Les données sont **toujours en base** mais **masquées** par manque de policies RLS.

---

## 🚀 PROCÉDURE DE RÉCUPÉRATION - 3 ÉTAPES

### **ÉTAPE 1 : Diagnostic complet**

Exécutez ce script dans **Supabase SQL Editor** :

```
supabase-scripts/diagnostic-complet-toutes-donnees.sql
```

Ce script va :
- 🔓 Désactiver temporairement RLS sur **toutes** les tables
- 📋 Lister **toutes les tables** de votre base
- 🏢 Afficher **toutes les organisations**
- 🚗 Chercher et afficher **tous les véhicules**
- 👤 Chercher et afficher **tous les chauffeurs**
- 👥 Afficher **tous les utilisateurs**
- 📊 Afficher un **résumé** avec les totaux
- 🔒 Réactiver RLS

**IMPORTANT** : **Partagez-moi le résumé final** qui ressemblera à :

```
📊 RÉSUMÉ DES DONNÉES
═══════════════════════════════════════
🏢 Organisations : 1
👥 Utilisateurs : 3
🚗 Véhicules : 1
👤 Chauffeurs : 1
═══════════════════════════════════════
```

---

### **ÉTAPE 2 : Fix RLS sur toutes les tables**

Une fois que nous avons confirmé que vos données sont là, exécutez :

```
supabase-scripts/fix-rls-toutes-tables.sql
```

Ce script va créer des policies RLS pour **toutes** vos tables :
- ✅ `organizations` → Tout le monde peut voir
- ✅ `vehicles` / `vehicules` → Tout le monde peut voir
- ✅ `drivers` / `chauffeurs` → Tout le monde peut voir
- ✅ `activity_log` → Tout le monde peut voir
- ✅ `user_settings` → Chacun voit ses propres settings

Les modifications (INSERT/UPDATE/DELETE) restent réservées aux **admins**.

---

### **ÉTAPE 3 : Configuration générale**

Exécutez ensuite le script complet pour tout le reste :

```
supabase-scripts/EXECUTE-MOI-MAINTENANT.sql
```

Ce script configure :
- ✅ Extension pgcrypto
- ✅ Récursion corrigée
- ✅ Suppression d'utilisateurs
- ✅ Création avec email confirmé
- ✅ Policies organizations

---

## 📋 ORDRE D'EXÉCUTION

```mermaid
1. diagnostic-complet-toutes-donnees.sql
   ↓ (Partagez le résultat)
2. fix-rls-toutes-tables.sql
   ↓
3. EXECUTE-MOI-MAINTENANT.sql
   ↓
4. Rechargez l'application
   ↓
5. ✅ Toutes vos données sont visibles !
```

---

## 🎯 SCRIPTS CRÉÉS POUR VOUS

| Script | Utilité | Quand l'exécuter |
|--------|---------|------------------|
| `diagnostic-complet-toutes-donnees.sql` | 🔍 Trouve **TOUT** | Maintenant |
| `fix-rls-toutes-tables.sql` | 🔧 Rend **TOUT** visible | Après diagnostic |
| `EXECUTE-MOI-MAINTENANT.sql` | ⚙️ Config générale | À la fin |

---

## ❓ QUE FAIRE SI...

### **Le diagnostic montre 0 organisations**
→ Les données ont vraiment été supprimées.
→ Vérifiez les backups Supabase : **Dashboard → Database → Backups**

### **Le diagnostic montre 0 véhicules mais 1 organisation**
→ Les véhicules sont dans une autre table ou ont été supprimés.
→ Vérifiez les logs : `SELECT * FROM activity_log WHERE action ILIKE '%véhicule%' OR action ILIKE '%vehicle%';`

### **Les tables vehicles/drivers n'existent pas**
→ Vos données sont peut-être dans d'autres tables.
→ Le diagnostic listera **toutes** les tables, vous verrez leur nom.

---

## 🔒 SÉCURITÉ

Les nouvelles policies permettent à **tous les utilisateurs authentifiés** de voir :
- Les organisations
- Les véhicules
- Les chauffeurs

Si vous voulez **restreindre** (ex: voir uniquement les véhicules de son organisation), modifiez les policies dans `fix-rls-toutes-tables.sql` :

```sql
-- Au lieu de USING (true), utilisez :
USING (
  -- Membres de l'organisation
  EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_members.organization_id = vehicles.organization_id
    AND organization_members.user_id = auth.uid()
  )
  OR
  -- Admins globaux
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
)
```

---

## ✅ RÉSULTAT ATTENDU

Après avoir exécuté les 3 scripts et rechargé l'application :

| Élément | Avant | Après |
|---------|-------|-------|
| Organisations | ❌ Invisibles | ✅ Visibles |
| Véhicules | ❌ Invisibles | ✅ Visibles |
| Chauffeurs | ❌ Invisibles | ✅ Visibles |
| Créer utilisateur | ❌ Email non confirmé | ✅ Confirmé auto |
| Ajouter à organisation | ❌ Erreur récursion | ✅ Fonctionne |
| Supprimer utilisateur | ❌ Reste dans Auth | ✅ Suppression complète |

---

## 🎯 ACTION IMMÉDIATE

**Exécutez maintenant** :

```sql
-- Dans Supabase SQL Editor, copiez-collez :
supabase-scripts/diagnostic-complet-toutes-donnees.sql
```

**Et partagez-moi le résultat** (surtout le résumé final) ! 📊

---

**Date :** 11 Janvier 2026  
**Statut :** En attente du diagnostic
