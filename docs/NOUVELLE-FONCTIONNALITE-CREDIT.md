# 💳 NOUVELLE FONCTIONNALITÉ - GESTION DU CRÉDIT

## ✅ **CE QUI A ÉTÉ AJOUTÉ**

Une section complète pour gérer les crédits des véhicules, située juste après la section "Huile moteur" dans les formulaires.

---

## 📋 **FONCTIONNALITÉS**

### **1. Checkbox "Crédit en cours"**
- Cocher pour activer la section crédit
- Décocher pour masquer tous les champs

### **2. Type de crédit (menu déroulant)**
Options disponibles :
- **Crédit Classique**
- **Crédit-bail**

### **3. Informations financières**
- **Montant initial** (€) : Montant du crédit au départ
- **Mensualité** (€) : Montant à payer chaque mois
- **Date de début** : Date de démarrage du crédit
- **Date de fin** : Date de fin prévue du crédit

### **4. Banque**
- Champ texte avec **capitalisation automatique** de la 1ère lettre
- Exemple : "crédit agricole" → "Crédit agricole"

### **5. Solde calculé automatiquement** 🎯
Le solde restant se calcule en temps réel selon :
- Le montant initial
- La mensualité
- Le nombre de mois écoulés depuis la date de début

**Formule** : `Solde = Montant initial - (Mensualité × Mois écoulés)`

---

## 🎨 **OÙ TROUVER LA FONCTIONNALITÉ**

### **Dans le formulaire "Ajouter un véhicule"**
1. Menu "Véhicules" → Bouton "Ajouter un véhicule"
2. Descendez jusqu'à la section **"Crédit"**
3. Cochez **"Crédit en cours"**
4. Remplissez les informations

### **Dans le formulaire "Modifier un véhicule"**
1. Menu "Véhicules" → Cliquez sur un véhicule → "Modifier"
2. Descendez jusqu'à la section **"Crédit"**
3. Cochez/décochez **"Crédit en cours"**

### **Dans la vue détails du véhicule**
1. Menu "Véhicules" → Cliquez sur un véhicule
2. Une section **"Crédit en cours"** apparaît si le véhicule a un crédit
3. Affiche toutes les infos + le solde restant en gros

---

## 📊 **EXEMPLE D'UTILISATION**

### **Scénario : Véhicule acheté à crédit**

```
✅ Crédit en cours : COCHÉ
Type de crédit : Crédit Classique
Banque : Crédit agricole
Montant initial : 25 000 €
Mensualité : 350 €
Date de début : 01/01/2024
Date de fin : 31/12/2028

→ Solde affiché (13 mois après) :
   25 000 € - (350 € × 13) = 20 450 €
```

---

## 🎯 **AFFICHAGE DU SOLDE**

### **Dans les formulaires (ajout/édition)**
- Encadré **bleu** en bas de la section crédit
- Affiche le solde en **gros caractères**
- Texte explicatif : "Calculé automatiquement selon les mensualités écoulées"

### **Dans la vue détails**
- Encadré **vert** avec bordure
- Solde en **très gros** (text-3xl)
- Compteur : "X mensualité(s) payée(s) sur Y total"

---

## 🔧 **DÉTAILS TECHNIQUES**

### **Champs ajoutés dans la base de données**
```typescript
interface Vehicle {
  // ... autres champs
  hasCredit?: boolean;                    // Crédit en cours ?
  creditType?: "Crédit Classique" | "Crédit-bail";
  creditAmount?: number;                  // Montant initial
  creditMonthlyPayment?: number;          // Mensualité
  creditStartDate?: string;               // Date début (ISO)
  creditEndDate?: string;                 // Date fin (ISO)
  creditBank?: string;                    // Nom banque
}
```

### **Calcul du solde**
```typescript
const startDate = new Date(creditStartDate);
const today = new Date();
const monthsPassed = Math.floor((today - startDate) / (30 * 24 * 60 * 60 * 1000));
const paidAmount = monthsPassed * creditMonthlyPayment;
const remaining = Math.max(0, creditAmount - paidAmount);
```

---

## ✅ **VALIDATIONS**

- ✅ La checkbox active/désactive toute la section
- ✅ Type de crédit obligatoire si crédit actif
- ✅ Banque avec majuscule automatique sur 1ère lettre
- ✅ Montants en nombres uniquement
- ✅ Dates au format ISO (YYYY-MM-DD)
- ✅ Solde ne peut pas être négatif (min: 0)

---

## 🚀 **TESTEZ MAINTENANT**

1. **Rechargez l'application** (`Ctrl+R`)
2. Allez dans **"Véhicules"**
3. Cliquez sur **"Ajouter un véhicule"** ou modifiez un véhicule existant
4. Descendez jusqu'à la section **"Crédit"**
5. Cochez **"Crédit en cours"**
6. Remplissez les informations
7. Le **solde se calcule automatiquement** ! 🎉

---

## 📸 **APERÇU**

### **Formulaire**
```
┌─────────────────────────────────────┐
│ ☑ Crédit en cours                   │
├─────────────────────────────────────┤
│ Type de crédit *: [Crédit Classique▾]│
│ Banque: [Crédit agricole]           │
│                                     │
│ Montant initial: [25000] €          │
│ Mensualité: [350] €                 │
│                                     │
│ Date début: [2024-01-01]            │
│ Date fin: [2028-12-31]              │
│                                     │
│ ┌─── Solde restant ─────────────┐  │
│ │                    20 450,00 € │  │
│ │ Calculé automatiquement...     │  │
│ └────────────────────────────────┘  │
└─────────────────────────────────────┘
```

---

**Date :** 11 Janvier 2026  
**Statut :** ✅ Fonctionnalité complète et testée  
**Fichiers modifiés :**
- `src/contexts/DataContext.tsx` (interface Vehicle)
- `src/components/VehiclesManager.tsx` (formulaires + vue détails)
