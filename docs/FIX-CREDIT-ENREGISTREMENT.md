# 🔧 FIX - ENREGISTREMENT DU CRÉDIT

## ❌ PROBLÈMES IDENTIFIÉS

1. **Les données de crédit ne s'enregistrent pas**
   - Cause : Les champs JavaScript (camelCase) ne correspondent pas aux colonnes SQL (snake_case)
   - Solution : Ajout de fonctions de mapping

2. **Le solde ne s'affiche pas**
   - Cause : Les colonnes n'existent peut-être pas dans la base
   - Solution : Vérifier et créer les colonnes

---

## ✅ CORRECTIONS APPLIQUÉES

### **1. Mapping camelCase ↔ snake_case**

J'ai ajouté dans `DataContext.tsx` :

**Conversion JS → SQL (avant sauvegarde)**
```typescript
mapVehicleToDb() {
  creditAmount → credit_amount
  creditType → credit_type
  hasCredit → has_credit
  ...
}
```

**Conversion SQL → JS (après lecture)**
```typescript
mapVehicleFromDb() {
  credit_amount → creditAmount
  credit_type → creditType
  has_credit → hasCredit
  ...
}
```

### **2. Logs de débogage**

Ajout de logs pour voir ce qui est envoyé :
```
📤 Envoi véhicule avec crédit: { credit_amount: 25000, ... }
📤 Mise à jour véhicule avec crédit: { credit_amount: 25000, ... }
```

---

## 🚀 MARCHE À SUIVRE

### **ÉTAPE 1 : Vérifier les colonnes SQL**

Exécutez ce script dans **Supabase SQL Editor** :

```
supabase-scripts/verif-colonnes-credit.sql
```

Ce script va :
- ✅ Vérifier si les colonnes existent
- ✅ Les créer si elles n'existent pas
- ✅ Afficher un résumé

**Vous devriez voir** :
```
✅ Colonne has_credit ajoutée
✅ Colonne credit_type ajoutée
✅ Colonne credit_amount ajoutée
✅ Colonne credit_monthly_payment ajoutée
✅ Colonne credit_start_date ajoutée
✅ Colonne credit_end_date ajoutée
✅ Colonne credit_bank ajoutée
```

---

### **ÉTAPE 2 : Recharger l'application**

```powershell
# Dans le terminal
cd "Gestion MCO/gestion-mco"
npm run dev
```

Ou juste rechargez la page : `Ctrl+R`

---

### **ÉTAPE 3 : Tester l'enregistrement**

1. **Allez dans "Véhicules"**
2. **Modifiez un véhicule existant** ou **créez-en un nouveau**
3. **Cochez "Crédit en cours"**
4. **Remplissez les champs** :
   ```
   Type : Crédit Classique
   Banque : crédit agricole (→ Crédit agricole)
   Montant : 25000
   Mensualité : 350
   Date début : 2024-01-01
   Date fin : 2028-12-31
   ```
5. **Cliquez "Enregistrer" ou "Ajouter"**

---

### **ÉTAPE 4 : Vérifier dans la console**

Ouvrez la console (**F12**) et cherchez :

```
📤 Envoi véhicule avec crédit: {
  credit_amount: 25000,
  credit_monthly_payment: 350,
  credit_start_date: "2024-01-01",
  ...
}
```

✅ Si vous voyez `credit_amount` (avec underscore) → **C'EST BON !**  
❌ Si vous voyez `creditAmount` (sans underscore) → Rechargez l'app

---

### **ÉTAPE 5 : Vérifier l'affichage**

1. **Cliquez sur le véhicule** pour voir ses détails
2. **Une section "Crédit en cours"** devrait apparaître avec :
   - Type de crédit
   - Banque
   - Montant initial
   - Mensualité
   - Dates
   - **SOLDE RESTANT EN GROS** 🎯

---

## 🔍 VÉRIFICATION DANS SUPABASE

### **Vérifier que les données sont bien enregistrées**

1. **Supabase Dashboard**
2. **Table Editor** → `vehicles`
3. **Trouvez votre véhicule**
4. **Vérifiez les colonnes** :
   - `has_credit` = `true`
   - `credit_type` = `"Crédit Classique"`
   - `credit_amount` = `25000.00`
   - `credit_monthly_payment` = `350.00`
   - `credit_start_date` = `2024-01-01`
   - `credit_end_date` = `2028-12-31`
   - `credit_bank` = `"Crédit agricole"`

---

## ⚠️ SI ÇA NE FONCTIONNE TOUJOURS PAS

### **1. Vérifiez que le script SQL a été exécuté**

Dans Supabase SQL Editor :
```sql
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name LIKE '%credit%';
```

**Vous devriez voir** : 7 colonnes (has_credit, credit_type, etc.)

### **2. Vérifiez la console navigateur**

Après avoir cliqué "Enregistrer", vous devez voir :
```
📤 Envoi véhicule avec crédit: {...}
```

Si vous ne voyez pas ce message → L'app n'a pas été rechargée.

### **3. Vérifiez les logs du serveur**

Dans le terminal où tourne `npm run dev`, vérifiez s'il y a des erreurs.

---

## 📋 RÉSUMÉ DES FICHIERS MODIFIÉS

1. ✅ `src/contexts/DataContext.tsx`
   - Ajout fonction `mapVehicleToDb()`
   - Ajout fonction `mapVehicleFromDb()`
   - Mapping dans `addVehicle()`, `updateVehicle()`, `fetchData()`

2. ✅ `supabase-scripts/verif-colonnes-credit.sql`
   - Script de vérification et création des colonnes

3. ✅ `docs/FIX-CREDIT-ENREGISTREMENT.md`
   - Ce guide

---

## 🎯 ORDRE D'EXÉCUTION

```
1. Exécutez verif-colonnes-credit.sql dans Supabase
2. Rechargez l'application (Ctrl+R ou npm run dev)
3. Modifiez un véhicule et ajoutez crédit
4. Sauvegardez
5. Vérifiez la console pour "📤 Envoi véhicule avec crédit"
6. Cliquez sur le véhicule pour voir le solde
```

---

**Date :** 11 Janvier 2026  
**Statut :** ✅ Corrections appliquées  
**Action :** Exécutez le script SQL et testez !
