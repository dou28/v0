# 🔒 GUIDE COMPLET : SÉPARATION TOTALE DES ORGANISATIONS

**Date :** 11 Janvier 2026  
**Objectif :** Garantir que CHAQUE donnée appartient à UNE organisation

---

## 🎯 **LE PROBLÈME**

Vous voyez les données de "Marchand & CO" quand vous êtes dans "Ma SCI" !

**Cause :** Les données n'ont PAS d'`organization_id` ou les RLS policies ne filtrent pas correctement.

---

## ✅ **LA SOLUTION COMPLÈTE**

### **ÉTAPE 1 : Configurer la base de données** (2 minutes)

**Exécutez dans Supabase SQL Editor :**
```bash
supabase-scripts/FIX-SEPARATION-COMPLETE.sql
```

**Ce script va :**
1. ✅ Vérifier que TOUTES les tables ont `organization_id`
2. ✅ Ajouter `organization_id` si manquante
3. ✅ Nettoyer et recréer TOUTES les RLS policies
4. ✅ Garantir que chaque utilisateur ne voit QUE ses organisations

**Tables configurées :**
- ✅ `vehicles` → Chaque véhicule lié à UNE organisation
- ✅ `drivers` → Chaque chauffeur lié à UNE organisation
- ✅ `clients` → Chaque client lié à UNE organisation
- ✅ `trips` → Chaque course liée à UNE organisation
- ✅ `invoices` → Chaque facture liée à UNE organisation
- ✅ `documents` → Chaque document lié à UNE organisation
- ✅ `notes` → Chaque note liée à UNE organisation
- ✅ `interventions` → Chaque intervention liée à UNE organisation

---

### **ÉTAPE 2 : Assigner les données existantes** (1 minute)

Si vous avez déjà des données, il faut leur assigner un `organization_id` :

```sql
-- Exemple : Assigner tous les véhicules à "Marchand & CO"
UPDATE vehicles
SET organization_id = '[ID de Marchand & CO]'
WHERE organization_id IS NULL;

-- Assigner tous les chauffeurs
UPDATE drivers
SET organization_id = '[ID de Marchand & CO]'
WHERE organization_id IS NULL;

-- Assigner tous les clients
UPDATE clients
SET organization_id = '[ID de Marchand & CO]'
WHERE organization_id IS NULL;
```

**Comment trouver l'ID de votre organisation ?**
```sql
SELECT id, name, type FROM organizations WHERE name = 'Marchand & CO';
```

---

### **ÉTAPE 3 : Vérifier dans l'application**

Le code frontend **DOIT** toujours inclure `organization_id` lors de la création :

**✅ BON EXEMPLE** (DataContext.tsx) :
```typescript
const addVehicle = async (vehicle: Omit<Vehicle, 'id'>) => {
  // ✅ Ajouter automatiquement l'organization_id
  const payload = {
    ...vehicle,
    organization_id: organizationId  // ✅ TOUJOURS inclure !
  };
  
  const { data, error } = await supabase
    .from('vehicles')
    .insert(payload)
    .select()
    .single();
    
  if (error) throw error;
  setVehicles(prev => [...prev, data]);
};
```

**❌ MAUVAIS EXEMPLE** :
```typescript
const addVehicle = async (vehicle: Omit<Vehicle, 'id'>) => {
  // ❌ Pas d'organization_id !
  const { data, error } = await supabase
    .from('vehicles')
    .insert(vehicle)  // ❌ ERREUR : pas d'organization_id
    .select()
    .single();
};
```

---

## 🔍 **VÉRIFICATION**

### **Test 1 : Voir les organization_id**

```sql
SELECT 
  v.id,
  v.immatriculation,
  v.organization_id,
  o.name as organisation
FROM vehicles v
LEFT JOIN organizations o ON v.organization_id = o.id;
```

**Résultat attendu :**
```json
{
  "immatriculation": "AB-123-CD",
  "organization_id": "uuid-marchand",
  "organisation": "Marchand & CO"
}
```

**Si `organization_id` est NULL → PROBLÈME !**

---

### **Test 2 : Changer d'organisation**

1. **Allez dans "Marchand & CO"**
   - Notez les véhicules affichés
   
2. **Allez dans "Ma SCI"**
   - ✅ Les véhicules sont DIFFÉRENTS ? → OK !
   - ❌ Les mêmes véhicules ? → Problème !

---

### **Test 3 : Ajouter un véhicule**

1. **Dans "Ma SCI"**, ajoutez un véhicule :
   - Immatriculation : "TEST-SCI"
   
2. **Vérifiez dans la BDD** :
```sql
SELECT 
  immatriculation,
  organization_id,
  (SELECT name FROM organizations WHERE id = organization_id) as org_name
FROM vehicles
WHERE immatriculation = 'TEST-SCI';
```

**Résultat attendu :**
```json
{
  "immatriculation": "TEST-SCI",
  "organization_id": "[ID de Ma SCI]",
  "org_name": "Ma SCI"
}
```

✅ Si `organization_id` = ID de "Ma SCI" → **PARFAIT !**  
❌ Si `organization_id` = NULL ou autre → **PROBLÈME !**

---

## 🚨 **SI ÇA NE MARCHE TOUJOURS PAS**

### **Problème 1 : Vous êtes admin**

Les admins voient TOUTES les organisations par défaut (c'est voulu).

**Test :** Créez un utilisateur "manager" et testez avec lui.

### **Problème 2 : RLS policies incorrectes**

Ré-exécutez :
```bash
supabase-scripts/FIX-SEPARATION-COMPLETE.sql
```

### **Problème 3 : Code frontend ne met pas l'organization_id**

Vérifiez dans `DataContext.tsx` que TOUS les `insert` incluent `organization_id`.

---

## 📋 **CHECKLIST COMPLÈTE**

- [ ] ✅ Exécuté `FIX-SEPARATION-COMPLETE.sql`
- [ ] ✅ Toutes les tables ont `organization_id`
- [ ] ✅ RLS policies recréées (4 par table)
- [ ] ✅ Données existantes assignées à une organisation
- [ ] ✅ Code frontend inclut toujours `organization_id`
- [ ] ✅ Test : Changement d'organisation montre des données différentes
- [ ] ✅ Test : Nouveau véhicule a le bon `organization_id`

---

## 🎯 **RÈGLE D'OR**

**CHAQUE insert DOIT inclure `organization_id` !**

```typescript
// ✅ TOUJOURS comme ça :
await supabase
  .from('n_importe_quelle_table')
  .insert({
    ...donnees,
    organization_id: organizationId  // ✅ OBLIGATOIRE !
  });

// ❌ JAMAIS comme ça :
await supabase
  .from('n_importe_quelle_table')
  .insert(donnees);  // ❌ Pas d'organization_id !
```

---

## ✅ **APRÈS CES ÉTAPES**

- ✅ "Marchand & CO" ne voit QUE ses données
- ✅ "Ma SCI" ne voit QUE ses données
- ✅ Aucun mélange possible
- ✅ Chaque donnée appartient à UNE organisation

---

**🔥 EXÉCUTEZ `FIX-SEPARATION-COMPLETE.sql` MAINTENANT ! 🔥**

Puis testez en changeant d'organisation. Les données doivent être DIFFÉRENTES ! 🎯
