# ⚡ INSTALLATION RAPIDE - MULTI-ENTREPRISES TAXI

**Date :** 11 Janvier 2026

---

## 🎯 **OBJECTIF**

Activer le système de gestion multi-entreprises de taxi en **3 étapes simples**.

---

## 📋 **ÉTAPE 1 : CRÉER LA TABLE SUPABASE** ⏱️ 2 min

### **1️⃣ Ouvrez Supabase**
- Allez sur [https://supabase.com](https://supabase.com)
- Connectez-vous à votre projet

### **2️⃣ Ouvrez SQL Editor**
- Menu de gauche → **SQL Editor**
- Cliquez sur **"New query"**

### **3️⃣ Copiez-collez ce script**

Ouvrez le fichier :
```
supabase-scripts/create-taxi-companies-table.sql
```

**Ou copiez directement depuis Cursor et collez dans l'éditeur SQL**

### **4️⃣ Exécutez**
- Cliquez sur **"Run"** (ou `Ctrl+Enter`)
- Attendez quelques secondes

### **✅ Vérification**
Vous devriez voir :
```
✅ TABLE CRÉÉE
nb_tables: 1
```

**Si erreur :** Envoyez-moi le message d'erreur.

---

## 📋 **ÉTAPE 2 : RECHARGER L'APPLICATION** ⏱️ 10 sec

### **Dans votre navigateur :**
```
Ctrl + Shift + R
```
(ou `Cmd + Shift + R` sur Mac)

**Cela vide le cache et recharge l'application avec le nouveau code.**

---

## 📋 **ÉTAPE 3 : CRÉER VOTRE PREMIÈRE ENTREPRISE** ⏱️ 2 min

### **1️⃣ Allez dans "Gestion des Compagnies de Taxi"**
- Depuis le menu principal

### **2️⃣ Cliquez sur "+ Ajouter une entreprise"**

### **3️⃣ Remplissez le formulaire**

**Exemple :**
```
Nom de l'entreprise : Taxi Parisien Pro
SIRET : 123 456 789 00012
Siège social : 15 Avenue des Champs-Élysées, 75008 Paris

Personnes concernées :
├─ Nom : DUPONT
├─ Prénom : Jean
└─ Téléphone : 0123456789 (sera formaté : 01 23 45 67 89)

Cartes professionnelles :
├─ Prénom : Jean (sera capitalisé)
└─ Numéro : 123456789
```

### **4️⃣ Cliquez sur "Enregistrer"**

### **✅ Résultat**
Votre première entreprise de taxi apparaît dans la liste ! 🎉

---

## 🚗 **ÉTAPE BONUS : AJOUTER UN VÉHICULE** ⏱️ 1 min

### **1️⃣ Dans la carte de l'entreprise**
Cliquez sur **"+ Ajouter un véhicule"**

### **2️⃣ Remplissez**
```
Modèle : Peugeot 508
Immatriculation : AB-123-CD
Type : Taxi
Places : 4
Ville de départ : Paris
Code postal : 75008
Commune ADS : Paris
```

### **3️⃣ Enregistrez**

### **✅ Résultat**
Le véhicule apparaît sous votre entreprise ! 🚕

---

## 🎉 **C'EST TERMINÉ !**

Vous pouvez maintenant :
- ✅ Créer plusieurs entreprises de taxi
- ✅ Chacune avec son propre nom, SIRET, contacts
- ✅ Ajouter des véhicules à chaque entreprise
- ✅ Visualiser sur la carte interactive
- ✅ Gérer indépendamment chaque entreprise

---

## 🚨 **EN CAS DE PROBLÈME**

### **Problème 1 : "Table already exists"**
**Solution :** La table existe déjà, passez directement à l'étape 2.

### **Problème 2 : "Aucune entreprise à afficher" après recharge**
**Solution :** C'est normal ! Créez votre première entreprise (Étape 3).

### **Problème 3 : "Organization ID manquant"**
**Solution :** Vérifiez que vous êtes bien connecté et membre d'une organisation.

### **Problème 4 : Les véhicules existants ne s'affichent pas**
**Solution :** Ils n'ont pas encore de `taxi_company_id`. Créez une entreprise et ajoutez-les manuellement pour le moment.

---

## 📞 **BESOIN D'AIDE ?**

Envoyez-moi :
1. Le message d'erreur exact (screenshot ou copie)
2. L'étape où ça bloque
3. Ce que vous avez essayé

---

**TEMPS TOTAL : ~5 MINUTES** ⚡

**ALLONS-Y !** 🚀🚕
