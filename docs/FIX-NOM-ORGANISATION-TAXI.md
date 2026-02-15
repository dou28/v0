# ✅ CORRECTION : NOM D'ORGANISATION ÉCRASÉ

**Date :** 11 Janvier 2026

---

## 🚨 **PROBLÈME IDENTIFIÉ**

Quand vous modifiez l'entreprise dans le module "Gestion des Compagnies de Taxi", le nom de votre organisation principale ("Marchand & CO") était écrasé par le nom saisi dans le formulaire.

**Symptôme :**
- Vous créez/modifiez une entreprise dans le module Taxi
- Le nom "Marchand & CO" devient "gcmt du centre" (ou autre)
- L'organisation change de nom partout dans l'application

---

## 🔧 **CORRECTIONS APPORTÉES**

### **1️⃣ Le nom n'est plus modifiable dans le formulaire Taxi**

Le champ "Nom de l'entreprise" est maintenant **désactivé** et en lecture seule dans le formulaire.

**Avant :**
```
Nom de l'entreprise * : [Taxi Parisien Pro]  ← Modifiable
```

**Maintenant :**
```
Nom de l'organisation : [Marchand & CO]  ← Lecture seule
ℹ️ Le nom de l'organisation ne peut pas être modifié ici.
   Utilisez les paramètres de l'organisation.
```

---

### **2️⃣ L'update Supabase ne modifie plus le nom**

Le code ne met plus à jour le champ `name` de l'organisation.

**Avant :**
```typescript
.update({
  name: formCompany.name,  ← ÉCRASAIT le nom
  siret: formCompany.siret,
  contacts: ...,
  address: ...,
})
```

**Maintenant :**
```typescript
.update({
  // NOTE: On ne modifie PAS le nom de l'organisation principale ici
  siret: formCompany.siret,
  contacts: ...,
  address: ...,
})
```

---

### **3️⃣ La validation n'exige plus le nom**

**Avant :**
```typescript
if (!formCompany.name?.trim() || !formCompany.siret?.trim()) {
  toast.error("Nom et SIRET obligatoires");
}
```

**Maintenant :**
```typescript
if (!formCompany.siret?.trim()) {
  toast.error("SIRET obligatoire");
}
```

---

## 🔄 **RESTAURER LE BON NOM**

Si votre organisation a déjà été renommée par erreur, utilisez ce script SQL :

### **Option 1 : Script automatique**
Exécutez dans Supabase SQL Editor :
```sql
-- Voir le fichier : supabase-scripts/restaurer-nom-marchand-auto.sql
```

### **Option 2 : Script manuel**
```sql
-- 1. Trouver votre organisation
SELECT id, name, type FROM organizations 
WHERE name ILIKE '%gcmt%' OR name ILIKE '%marchand%';

-- 2. Restaurer le nom (remplacez VOTRE_ID_ICI)
UPDATE organizations 
SET name = 'Marchand & CO'
WHERE id = 'VOTRE_ID_ICI';

-- 3. Vérifier
SELECT id, name FROM organizations WHERE name = 'Marchand & CO';
```

---

## 📋 **FORMULAIRE TAXI MODIFIÉ**

### **Champs maintenant dans le formulaire :**

```
┌─────────────────────────────────────────────────────┐
│ Nom de l'organisation                               │
│ [Marchand & CO] ← LECTURE SEULE                    │
│ ℹ️ Le nom ne peut pas être modifié ici             │
├─────────────────────────────────────────────────────┤
│ Siège social *                                      │
│ [15 Avenue des Champs-Élysées, 75008 Paris]        │
├─────────────────────────────────────────────────────┤
│ Numéro SIRET *                                      │
│ [123 456 789 00012]                                 │
├─────────────────────────────────────────────────────┤
│ Personnes concernées                                │
│ [CORDIER] [Duncan] [05 68 54 58 00] [🗑️]          │
│ [+ Ajouter une personne]                            │
├─────────────────────────────────────────────────────┤
│ Cartes professionnelles                             │
│ [Jean] [123456789] [🗑️]                            │
│ [+ Ajouter une carte pro]                           │
└─────────────────────────────────────────────────────┘
```

---

## 🎯 **POURQUOI CETTE CORRECTION ?**

### **Problème :**
Le module "Gestion des Compagnies de Taxi" gère en fait **l'organisation principale** (Marchand & CO), pas des entreprises séparées comme dans d'autres modules de gestion de flotte.

### **Solution :**
- Le nom de l'organisation est **protégé** contre les modifications accidentelles
- Seuls les détails (SIRET, contacts, adresse, cartes pro) sont modifiables
- Pour changer le nom de l'organisation, il faut passer par les **Paramètres de l'organisation** (fonctionnalité à venir)

---

## ⚡ **TESTEZ MAINTENANT**

**1️⃣ Rechargez :** `Ctrl+Shift+R`

**2️⃣ Allez dans "Gestion des Compagnies de Taxi"**

**3️⃣ Cliquez sur "Modifier l'entreprise" (bouton Edit)**

**4️⃣ Vérifiez :**
- ✅ Le champ "Nom de l'organisation" est **grisé** (désactivé)
- ✅ Il affiche "Marchand & CO" (ou votre nom d'organisation)
- ✅ Un message d'info apparaît en dessous
- ✅ Vous pouvez modifier : SIRET, adresse, contacts, cartes pro
- ✅ Vous NE pouvez PAS modifier le nom

**5️⃣ Enregistrez :**
- Cliquez sur "Enregistrer"
- Vérifiez que le nom "Marchand & CO" n'a pas changé
- Vérifiez que les autres modifications sont bien sauvegardées

---

## 🔄 **SI LE NOM A DÉJÀ ÉTÉ MODIFIÉ**

**1️⃣ Allez dans Supabase SQL Editor**

**2️⃣ Exécutez :**
```sql
-- Fichier : supabase-scripts/restaurer-nom-marchand-auto.sql
```

**3️⃣ Vérifiez :**
```sql
SELECT id, name, type FROM organizations 
WHERE name = 'Marchand & CO';
```

**4️⃣ Rechargez l'application**

---

## 📝 **FICHIERS MODIFIÉS**

- ✅ `Gestion MCO/gestion-mco/src/components/TaxiFleetDashboard.tsx`
  - Champ nom désactivé
  - Update sans modification du nom
  - Validation sans le nom

**Scripts SQL créés :**
- ✅ `supabase-scripts/fix-nom-marchand-co.sql` (manuel)
- ✅ `supabase-scripts/restaurer-nom-marchand-auto.sql` (automatique)

---

**LE NOM DE L'ORGANISATION EST MAINTENANT PROTÉGÉ !** 🔒✨
