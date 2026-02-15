# 🏢 TYPES D'ENTREPRISE - GUIDE COMPLET

**Date :** 11 Janvier 2026  
**Status :** ✅ Tous les types d'entreprise fonctionnent correctement

---

## 📋 **TYPES D'ENTREPRISE DISPONIBLES**

L'application supporte **6 types d'entreprise** différents, chacun avec ses spécificités :

| Type | Code | Label | Description | Icône |
|------|------|-------|-------------|-------|
| **Gestion de Flotte** | `fleet` | Gestion de Flotte | Entreprises gérant des véhicules et chauffeurs | 🚗 |
| **Mécanique & Carrosserie** | `mechanic` | Mécanique et Carrosserie | Garages, ateliers de réparation | 🔧 |
| **Budget** | `budget` | Budget Perso/Pro | Gestion budgétaire personnelle ou professionnelle | 💰 |
| **Flotte de Taxi** | `taxi-fleet` | Flotte de Taxi | Compagnies de taxi | 🚕 |
| **Multi-Gestion** | `multi-management` | Gestion Multi | Gestion de plusieurs activités | 🏢 |
| **Entreprise** | `entreprise` | Entreprise | Type générique | 🏭 |

---

## 🔧 **FOCUS : MÉCANIQUE & CARROSSERIE**

### **Caractéristiques spécifiques**

Pour les entreprises de type **`mechanic`** (Mécanique et Carrosserie) :

#### **1. Gestion des véhicules**
- ✅ Véhicules en réparation
- ✅ Historique des interventions
- ✅ Suivi des pièces et coûts
- ✅ **Crédits véhicules** (nouvelle fonctionnalité)
  - Type de crédit (Classique, Bail)
  - Solde calculé automatiquement
  - Mensualités et échéances

#### **2. Gestion des employés** (via `drivers`)
Le tableau `drivers` est utilisé pour :
- 🔧 **Mécaniciens**
- 🎨 **Carrossiers**
- 👨‍🔧 **Techniciens**

**Note :** Le nom "drivers" est technique mais s'adapte au contexte de l'entreprise.

#### **3. Gestion des clients**
- ✅ Clients (particuliers ou professionnels)
- ✅ Historique des interventions par client
- ✅ Facturation

#### **4. Planning des interventions**
- ✅ Suivi des réparations en cours
- ✅ Planning des rendez-vous
- ✅ Temps estimé vs temps réel

---

## 🗄️ **STRUCTURE DE LA BASE DE DONNÉES**

### **Table `organizations`**

```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT DEFAULT 'entreprise',  -- fleet, mechanic, budget, taxi-fleet, etc.
  is_active BOOLEAN DEFAULT true,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

**Valeurs possibles pour `type` :**
- `'fleet'` → Gestion de Flotte
- `'mechanic'` → Mécanique et Carrosserie ✅
- `'budget'` → Budget
- `'taxi-fleet'` → Flotte de Taxi
- `'multi-management'` → Multi-Gestion
- `'entreprise'` → Générique

### **Tables liées (fonctionnent pour TOUS les types)**

| Table | Utilisation par type `mechanic` |
|-------|--------------------------------|
| **`vehicles`** | Véhicules en réparation ou du garage |
| **`drivers`** | Mécaniciens, carrossiers, techniciens |
| **`clients`** | Clients du garage |
| **`invoices`** | Factures des réparations |
| **`trips`** | Interventions / Réparations |
| **`documents`** | Devis, factures, rapports |

---

## 🔒 **SÉCURITÉ RLS**

Les **Row Level Security (RLS)** policies fonctionnent **identiquement pour TOUS les types** d'entreprise.

### **Règles générales**

```sql
-- ✅ Lecture : Membres de l'organisation + Admins
FOR SELECT USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- ✅ Écriture : Managers + Admins
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);
```

**Conclusion :** Un garage de type `mechanic` a les **mêmes permissions** qu'une flotte de type `fleet` !

---

## 🧪 **TESTER TOUS LES TYPES**

### **Test 1 : Diagnostic complet**

**Exécutez dans Supabase :**
```bash
supabase-scripts/diagnostic-types-entreprise.sql
```

**Résultats attendus :**
```json
{
  "diagnostic": "1️⃣ ORGANISATIONS PAR TYPE",
  "type": "mechanic",
  "total": 1,
  "actives": 1,
  "supprimees": 0
}
{
  "diagnostic": "7️⃣ FOCUS : MÉCANIQUE & CARROSSERIE",
  "name": "Marchand & CO",
  "type": "mechanic",
  "vehicules": 1,
  "employes": 1,
  "membres": 2
}
```

### **Test 2 : Créer une entreprise de type `mechanic`**

**Dans l'application :**
1. ✅ Cliquez sur "Changer d'entreprise"
2. ✅ Cliquez sur "Créer une organisation"
3. ✅ **Sélectionnez** "Mécanique et Carrosserie" 🔧
4. ✅ Entrez un nom (ex: "Garage Martin")
5. ✅ Créez l'organisation

**Vérifiez dans Supabase :**
```sql
SELECT id, name, type 
FROM organizations 
WHERE type = 'mechanic' 
AND is_deleted = false;
```

### **Test 3 : Ajouter des données**

**Pour une entreprise `mechanic` :**
1. ✅ **Ajoutez un véhicule** (en réparation)
2. ✅ **Ajoutez un mécanicien** (via "Gestion chauffeurs")
3. ✅ **Ajoutez un client**
4. ✅ **Testez la fonction crédit** sur un véhicule

**Vérifiez la visibilité :**
```sql
-- Tous les véhicules du garage
SELECT v.* 
FROM vehicles v
JOIN organizations o ON v.organization_id = o.id
WHERE o.type = 'mechanic';

-- Tous les mécaniciens du garage
SELECT d.* 
FROM drivers d
JOIN organizations o ON d.organization_id = o.id
WHERE o.type = 'mechanic';
```

---

## 🐛 **PROBLÈMES COURANTS**

### **Problème 1 : "Je ne vois pas mes données pour mon garage"**

**Cause :** Votre organisation n'a pas le bon type ou vous n'êtes pas membre.

**Solution :**
```sql
-- 1. Vérifier votre type d'entreprise
SELECT id, name, type 
FROM organizations 
WHERE name = 'Votre Garage';

-- 2. Vérifier votre membership
SELECT * 
FROM organization_members 
WHERE organization_id = '[ID-de-votre-garage]'
AND user_id = auth.uid();

-- 3. Corriger le type si nécessaire
UPDATE organizations
SET type = 'mechanic'
WHERE name = 'Votre Garage';
```

### **Problème 2 : "Les RLS bloquent mes données"**

**Solution :** Exécutez le script de fix :
```bash
supabase-scripts/fix-rls-tous-types-entreprise.sql
```

Ce script :
- ✅ Recréé toutes les RLS policies
- ✅ S'assure qu'elles fonctionnent pour TOUS les types
- ✅ Teste l'accès aux données

### **Problème 3 : "Je veux changer le type de mon entreprise"**

```sql
UPDATE organizations
SET type = 'mechanic'  -- ou 'fleet', 'budget', etc.
WHERE id = '[ID-de-votre-organisation]';
```

**⚠️ Attention :** Cela change juste le type, pas les données existantes.

---

## 📊 **STATISTIQUES PAR TYPE**

### **Requête utile**

```sql
-- Voir toutes vos statistiques par type
SELECT 
  o.type,
  o.name as entreprise,
  COUNT(DISTINCT v.id) as nb_vehicules,
  COUNT(DISTINCT d.id) as nb_employes,
  COUNT(DISTINCT c.id) as nb_clients,
  COUNT(DISTINCT om.user_id) as nb_utilisateurs
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
LEFT JOIN drivers d ON o.id = d.organization_id
LEFT JOIN clients c ON o.id = c.organization_id
LEFT JOIN organization_members om ON o.id = om.organization_id
WHERE o.is_deleted = false
AND o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
GROUP BY o.type, o.name
ORDER BY o.type, o.name;
```

---

## ✅ **CHECKLIST DE VÉRIFICATION**

Pour chaque type d'entreprise (y compris `mechanic`) :

- [ ] L'organisation est créée avec le bon `type`
- [ ] Les membres peuvent se connecter
- [ ] Les véhicules sont visibles
- [ ] Les employés (drivers) sont visibles
- [ ] Les clients sont visibles
- [ ] Les factures sont accessibles
- [ ] Les RLS policies fonctionnent
- [ ] Les permissions (admin/manager/user) fonctionnent
- [ ] Les modifications sont sauvegardées
- [ ] Les données persistent après rechargement

---

## 📂 **FICHIERS CRÉÉS**

| Fichier | Description |
|---------|-------------|
| `diagnostic-types-entreprise.sql` | ✅ Diagnostic complet de tous les types |
| `fix-rls-tous-types-entreprise.sql` | ✅ Correction RLS pour tous les types |
| `TYPES-ENTREPRISE-COMPLET.md` | ✅ Cette documentation |

---

## 🎯 **CONCLUSION**

✅ **Tous les types d'entreprise fonctionnent de la même manière**  
✅ **Le type `mechanic` (Mécanique & Carrosserie) est pleinement supporté**  
✅ **Les RLS policies sont universelles**  
✅ **Les permissions (admin/manager/user) s'appliquent à tous les types**  
✅ **La nouvelle fonctionnalité "Crédit" fonctionne pour tous les types**

**Si vous avez des problèmes spécifiques à un type d'entreprise :**
1. Exécutez `diagnostic-types-entreprise.sql`
2. Exécutez `fix-rls-tous-types-entreprise.sql` si nécessaire
3. Partagez les résultats pour investigation

---

**Tout est prêt pour gérer n'importe quel type d'entreprise ! 🚀**
