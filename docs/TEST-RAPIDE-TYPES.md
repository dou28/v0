# ⚡ TEST RAPIDE - TYPES D'ENTREPRISE

## 🎯 **OBJECTIF**
Vérifier que **tous les types d'entreprise** fonctionnent correctement, en particulier **Mécanique & Carrosserie** (type `mechanic`).

---

## 🧪 **TEST EN 3 MINUTES**

### **1️⃣ Diagnostic SQL** (30 secondes)

**Dans Supabase SQL Editor :**
```bash
Exécutez : supabase-scripts/diagnostic-types-entreprise.sql
```

**✅ Résultats attendus :**
```json
{
  "diagnostic": "1️⃣ ORGANISATIONS PAR TYPE",
  "type": "mechanic",
  "total": 1,  // Votre garage
  "actives": 1
}
```

Si vous voyez votre entreprise de type `mechanic`, **c'est bon !** ✅

---

### **2️⃣ Test dans l'application** (1 minute)

**Connectez-vous à l'application :**

1. ✅ **Allez dans** "Changer d'entreprise"
2. ✅ **Vérifiez** que votre garage apparaît avec l'icône 🔧
3. ✅ **Sélectionnez** votre garage
4. ✅ **Vérifiez** que vous voyez :
   - Vos véhicules
   - Vos employés (mécaniciens/carrossiers)
   - Vos clients

**Console (F12) :**
```
✅ Paramètres chargés depuis Supabase
✅ Profil chargé
```

---

### **3️⃣ Test d'ajout de données** (1 minute)

**Dans votre garage de type `mechanic` :**

1. ✅ **Gestion véhicules** → Ajoutez un véhicule test
   - Marque : "Test"
   - Modèle : "Garage"
   - Immatriculation : "TEST-123"
   
2. ✅ **Vérifiez** que le véhicule apparaît dans la liste

3. ✅ **Cliquez** sur le véhicule → "Voir détails"
   - ✅ Toutes les infos s'affichent
   - ✅ Section crédit visible (même si vide)

4. ✅ **Testez la fonction crédit** :
   - Modifiez le véhicule
   - Cochez "Crédit en cours"
   - Type : "Crédit Classique"
   - Montant : 20000 €
   - Mensualité : 500 €
   - Date de fin : Dans 1 an
   - Banque : "BNP"
   - ✅ Enregistrez
   - ✅ Vérifiez que le solde se calcule automatiquement

---

### **4️⃣ Vérification SQL finale** (30 secondes)

```sql
-- Vérifier que les données sont bien enregistrées
SELECT 
  o.type,
  o.name as garage,
  v.make,
  v.model,
  v.has_credit,
  v.credit_type
FROM organizations o
JOIN vehicles v ON o.id = v.organization_id
WHERE o.type = 'mechanic'
AND o.is_deleted = false;
```

**✅ Résultat attendu :**
```json
{
  "type": "mechanic",
  "garage": "Votre Garage",
  "make": "Test",
  "model": "Garage",
  "has_credit": true,
  "credit_type": "Crédit Classique"
}
```

---

## 🐛 **SI ÇA NE MARCHE PAS**

### **Problème : "Je ne vois pas mon garage"**

```sql
-- 1. Vérifier qu'il existe
SELECT id, name, type, is_active, is_deleted
FROM organizations
WHERE type = 'mechanic';

-- 2. Si is_deleted = true, réactiver
UPDATE organizations
SET is_deleted = false, is_active = true
WHERE type = 'mechanic';
```

### **Problème : "Je vois le garage mais pas les véhicules"**

```sql
-- Vérifier les RLS
SELECT * FROM vehicles; -- Si vide, problème RLS

-- FIX :
-- Exécutez supabase-scripts/fix-rls-tous-types-entreprise.sql
```

### **Problème : "Le type n'est pas 'mechanic'"**

```sql
-- Corriger le type
UPDATE organizations
SET type = 'mechanic'
WHERE name = 'Votre Garage';
```

---

## ✅ **CHECKLIST FINALE**

Pour votre garage (type `mechanic`) :

- [ ] ✅ Organisation visible dans Supabase
- [ ] ✅ Type = `mechanic`
- [ ] ✅ Visible dans l'application avec icône 🔧
- [ ] ✅ Véhicules accessibles
- [ ] ✅ Employés accessibles
- [ ] ✅ Peut ajouter un véhicule
- [ ] ✅ Fonction crédit fonctionne
- [ ] ✅ Modifications sauvegardées
- [ ] ✅ Données persistantes après rechargement

---

## 📋 **TEST POUR TOUS LES TYPES**

Si vous avez plusieurs types d'entreprise, testez chacun :

| Type | Test | Résultat |
|------|------|----------|
| 🔧 `mechanic` | Véhicule + Mécanicien + Crédit | ✅ |
| 🚗 `fleet` | Véhicule + Chauffeur + Planning | ✅ |
| 💰 `budget` | Transactions + Catégories | ✅ |
| 🚕 `taxi-fleet` | Taxi + Chauffeur + Courses | ✅ |

**Si UN type fonctionne, ils fonctionnent TOUS !**  
(Car les RLS et permissions sont identiques)

---

## 🔧 **SCRIPTS DISPONIBLES**

### **Diagnostic**
```bash
supabase-scripts/diagnostic-types-entreprise.sql
```
→ Voir toutes les stats par type

### **Fix RLS**
```bash
supabase-scripts/fix-rls-tous-types-entreprise.sql
```
→ Corriger les permissions pour TOUS les types

### **Diagnostic Crédit**
```bash
supabase-scripts/verif-colonnes-credit.sql
```
→ Vérifier les colonnes crédit

---

## ✅ **RÉSUMÉ**

**3 scripts SQL + 3 minutes de tests = Vérification complète ! 🎉**

**Si tout est ✅, votre application supporte parfaitement tous les types d'entreprise, y compris Mécanique & Carrosserie !**

---

**Besoin d'aide ? Partagez les résultats du diagnostic-types-entreprise.sql**
