# ✅ SYSTÈME MULTI-ENTREPRISES DE TAXI

**Date :** 11 Janvier 2026

---

## 🎯 **CE QUI A ÉTÉ CRÉÉ**

Un **vrai système multi-entreprises** pour gérer plusieurs entreprises de taxi au sein de votre organisation !

---

## 📊 **NOUVELLE STRUCTURE**

### **Avant :**
```
Organisation : Marchand & CO
└─ Tous les véhicules mélangés
```

### **Maintenant :**
```
Organisation : Marchand & CO
├─ Entreprise 1 : Taxi Parisien Pro
│  ├─ SIRET : 123 456 789 00012
│  ├─ Contacts : Jean DUPONT, Marie MARTIN
│  ├─ Cartes pro : ...
│  └─ Véhicules : 15
├─ Entreprise 2 : Taxi Lyonnais Express  
│  ├─ SIRET : 987 654 321 00098
│  ├─ Contacts : Pierre BERNARD
│  ├─ Cartes pro : ...
│  └─ Véhicules : 8
└─ Entreprise 3 : Taxi Méditerranée
   ├─ SIRET : 456 789 123 00045
   ├─ Contacts : Sophie LEGRAND
   ├─ Cartes pro : ...
   └─ Véhicules : 12
```

---

## 🗄️ **NOUVELLE TABLE SUPABASE**

### **Table : `taxi_companies`**
```sql
CREATE TABLE taxi_companies (
  id uuid PRIMARY KEY,
  organization_id uuid REFERENCES organizations(id),
  name text NOT NULL,
  siret text,
  headquarters text,
  contacts jsonb,
  pro_cards jsonb,
  created_at timestamp,
  updated_at timestamp,
  created_by uuid
);
```

### **Nouvelle colonne dans `vehicles` :**
```sql
ALTER TABLE vehicles 
ADD COLUMN taxi_company_id uuid REFERENCES taxi_companies(id);
```

**Lien :** Chaque véhicule est maintenant lié à une entreprise de taxi spécifique via `taxi_company_id`.

---

## 🔒 **SÉCURITÉ (RLS)**

### **Policies créées :**

**SELECT :** Voir les entreprises de votre organisation
```sql
Users can view taxi companies of their organization
```

**INSERT :** Admins et managers peuvent créer des entreprises
```sql
Admins and managers can create taxi companies
```

**UPDATE :** Admins et managers peuvent modifier
```sql
Admins and managers can update taxi companies
```

**DELETE :** Seuls les admins peuvent supprimer
```sql
Admins can delete taxi companies
```

---

## 🎨 **INTERFACE UTILISATEUR**

### **Page "Gestion des Compagnies de Taxi" :**

**1️⃣ Bouton "Ajouter une entreprise"**
- Crée une nouvelle entreprise de taxi
- Formulaire complet : Nom, SIRET, Adresse, Contacts, Cartes pro

**2️⃣ Liste des entreprises**
- Affiche toutes vos entreprises de taxi
- Carte par entreprise avec détails
- Statistiques des véhicules par entreprise

**3️⃣ Actions par entreprise**
- ✏️ **Modifier** : Éditer les détails
- 🗑️ **Supprimer** : Supprimer l'entreprise (admin uniquement)
- ➕ **Ajouter un véhicule** : Ajouter un véhicule à cette entreprise

**4️⃣ Gestion des véhicules**
- Chaque véhicule est lié à son entreprise
- Filtrage automatique par entreprise
- Carte interactive pour visualiser

---

## 📝 **COMMENT UTILISER**

### **ÉTAPE 1 : Créer la table Supabase**

**Allez dans Supabase SQL Editor et exécutez :**
```sql
-- Voir le fichier : supabase-scripts/create-taxi-companies-table.sql
```

**Ce script va :**
- ✅ Créer la table `taxi_companies`
- ✅ Ajouter la colonne `taxi_company_id` aux véhicules
- ✅ Configurer les RLS policies
- ✅ Créer les triggers et indexes

---

### **ÉTAPE 2 : Recharger l'application**

```
Ctrl + Shift + R
```

---

### **ÉTAPE 3 : Créer votre première entreprise**

1. Allez dans **"Gestion des Compagnies de Taxi"**
2. Cliquez sur **"+ Ajouter une entreprise"**
3. Remplissez le formulaire :
   ```
   Nom : Taxi Parisien Pro
   SIRET : 123 456 789 00012
   Siège social : 15 Avenue des Champs-Élysées, Paris
   
   Personnes concernées :
   - DUPONT Jean • 01 23 45 67 89
   - MARTIN Sophie • 06 98 76 54 32
   
   Cartes professionnelles :
   - Jean : 123456789
   - Sophie : 987654321
   ```
4. Cliquez sur **"Enregistrer"**

---

### **ÉTAPE 4 : Ajouter des véhicules**

1. Dans la carte de l'entreprise, cliquez sur **"+ Ajouter un véhicule"**
2. Remplissez les détails :
   ```
   Modèle : Peugeot 508
   Immatriculation : AB-123-CD
   Type : Taxi / Relais / LOTI
   Places : 4
   TPMR : Oui/Non
   Ville de départ : Paris
   Code postal : 75008
   Commune ADS : Paris
   Code postal ADS : 75000
   ```
3. Enregistrez

Le véhicule est automatiquement lié à l'entreprise ! 🚕

---

## 🔄 **FONCTIONNALITÉS**

### **Créer une entreprise :**
- ✅ Formulaire complet
- ✅ Validation des champs obligatoires
- ✅ Sauvegarde dans Supabase
- ✅ Lien avec votre organisation

### **Modifier une entreprise :**
- ✅ Bouton "Modifier" (icône crayon)
- ✅ Tous les champs modifiables
- ✅ Sauvegarde instantanée

### **Supprimer une entreprise :**
- ✅ Bouton "Supprimer" (icône poubelle)
- ✅ Confirmation de sécurité
- ✅ Les véhicules sont désassociés (pas supprimés)

### **Ajouter des véhicules :**
- ✅ Lien automatique avec l'entreprise
- ✅ Champs spécifiques taxi (ADS, départ, etc.)
- ✅ Affichage par entreprise

### **Carte interactive :**
- ✅ Mode "Carte" / "Liste"
- ✅ Marqueurs colorés par type (Taxi/Relais/LOTI)
- ✅ Filtrage par entreprise
- ✅ Zones ADS visualisées

---

## 📊 **STATISTIQUES PAR ENTREPRISE**

Chaque entreprise affiche :
- 🚗 **Total véhicules**
- 👥 **5 places, 7 places, 9 places**
- ♿ **TPMR**
- 🚕 **Taxi, Relais, LOTI**

---

## 🎯 **EXEMPLES D'UTILISATION**

### **Exemple 1 : Créer 3 entreprises**

**Entreprise 1 :**
```
Nom : Taxi Parisien Pro
SIRET : 123 456 789 00012
Véhicules : 15 taxis, 5 places
```

**Entreprise 2 :**
```
Nom : Taxi Lyonnais Express
SIRET : 987 654 321 00098
Véhicules : 8 taxis, 3 TPMR
```

**Entreprise 3 :**
```
Nom : Taxi Méditerranée
SIRET : 456 789 123 00045
Véhicules : 12 taxis + relais
```

### **Exemple 2 : Ajouter des véhicules**

**À Taxi Parisien Pro :**
- Peugeot 508 (AB-123-CD)
- Renault Talisman (EF-456-GH)
- Mercedes Classe E (IJ-789-KL)

**À Taxi Lyonnais Express :**
- Toyota Auris (MN-012-OP)
- Skoda Octavia (QR-345-ST)

---

## ⚡ **TESTEZ MAINTENANT**

### **1️⃣ Exécutez le script SQL**
```sql
-- Dans Supabase SQL Editor :
-- Fichier : supabase-scripts/create-taxi-companies-table.sql
```

**Résultat attendu :**
```
✅ TABLE CRÉÉE
nb_tables: 1

Colonne | Type | Nullable
--------|------|----------
id | uuid | NO
organization_id | uuid | NO
name | text | NO
siret | text | YES
...
```

---

### **2️⃣ Rechargez l'application**
```
Ctrl + Shift + R
```

---

### **3️⃣ Allez dans "Gestion des Compagnies de Taxi"**

**Vous devriez voir :**
- ✅ Boutons : Liste / Carte / + Ajouter une entreprise
- ✅ Message : "Aucune entreprise à afficher" (si première utilisation)
- ✅ Bouton "+ Ajouter une entreprise" actif

---

### **4️⃣ Créez votre première entreprise**
1. Cliquez sur "+ Ajouter une entreprise"
2. Remplissez le formulaire
3. Enregistrez
4. ✅ L'entreprise apparaît dans la liste !

---

### **5️⃣ Ajoutez des véhicules**
1. Cliquez sur "+ Ajouter un véhicule" dans la carte de l'entreprise
2. Remplissez les détails
3. Enregistrez
4. ✅ Le véhicule apparaît sous l'entreprise !

---

## 🔄 **MIGRATION DES DONNÉES EXISTANTES**

Si vous avez déjà des véhicules dans votre organisation :

**Option 1 : Créer une entreprise et y déplacer les véhicules manuellement**

**Option 2 : Script SQL pour migration automatique**
```sql
-- Créer une entreprise par défaut
INSERT INTO taxi_companies (organization_id, name, siret)
VALUES ('VOTRE_ORG_ID', 'Marchand & CO - Flotte Taxi', 'VOTRE_SIRET')
RETURNING id;

-- Lier tous les véhicules taxi existants à cette entreprise
UPDATE vehicles
SET taxi_company_id = 'ID_DE_LA_NOUVELLE_ENTREPRISE'
WHERE organization_id = 'VOTRE_ORG_ID' 
  AND isTaxi = true
  AND taxi_company_id IS NULL;
```

---

## 📁 **FICHIERS MODIFIÉS**

### **Nouveaux fichiers :**
- ✅ `supabase-scripts/create-taxi-companies-table.sql`

### **Fichiers modifiés :**
- ✅ `Gestion MCO/gestion-mco/src/components/TaxiFleetDashboard.tsx`
  - Chargement depuis `taxi_companies`
  - CRUD complet
  - Liaison véhicules ↔ entreprises

---

## 🎉 **AVANTAGES DU NOUVEAU SYSTÈME**

### **✅ Séparation claire**
Chaque entreprise a ses propres détails, contacts, cartes pro.

### **✅ Gestion indépendante**
Modifiez une entreprise sans affecter les autres.

### **✅ Statistiques précises**
Nombre de véhicules par entreprise.

### **✅ Évolutif**
Ajoutez autant d'entreprises que nécessaire.

### **✅ Sécurisé**
RLS policies garantissent l'accès uniquement aux membres de l'organisation.

### **✅ Performant**
Indexes sur `organization_id` et `taxi_company_id`.

---

**VOTRE SYSTÈME MULTI-ENTREPRISES EST PRÊT !** 🚕✨

**EXÉCUTEZ LE SCRIPT SQL ET TESTEZ !** 🚀
