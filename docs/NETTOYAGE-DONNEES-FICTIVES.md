# 🧹 NETTOYAGE COMPLET - DONNÉES FICTIVES

**Date :** 11 Janvier 2026  
**Objectif :** Supprimer TOUTES les données fictives et connecter TOUT à Supabase

---

## 📋 **DONNÉES FICTIVES DÉTECTÉES**

### 1️⃣ **MechanicManager.tsx**
❌ **Lignes 79-118** : 3 interventions mécaniques fictives
```typescript
const [works, setWorks] = useState<MechanicWork[]>([
  { id: "1", vehicule: "ABC-123-FR", client: "Dupont Jean", ... },
  { id: "2", vehicule: "XYZ-456-FR", client: "Martin Sophie", ... },
  { id: "3", vehicule: "DEF-789-FR", client: "Bernard Paul", ... },
]);
```
✅ **Solution** : Charger depuis table `interventions` ou `trips`

---

### 2️⃣ **BodyworkManager.tsx**
❌ **Lignes 79-118** : 3 travaux de carrosserie fictifs
```typescript
const [works, setWorks] = useState<BodyworkWork[]>([
  { id: "1", vehicule: "ABC-123-FR", ... },
  { id: "2", vehicule: "XYZ-456-FR", ... },
  { id: "3", vehicule: "DEF-789-FR", ... },
]);
```
✅ **Solution** : Charger depuis table `interventions` ou créer table `bodywork_jobs`

---

### 3️⃣ **AccessControlPanel.tsx**
❌ **Lignes 74-99** : Rôles et permissions fictifs
```typescript
const [roles, setRoles] = useState<Role[]>([
  { id: "1", name: "Administrateur", userCount: 5, ... },
  { id: "2", name: "Gestionnaire", userCount: 12, ... },
  { id: "3", name: "Utilisateur", userCount: 78, ... },
]);
```
✅ **Solution** : Charger depuis `user_profiles` pour compter les vrais rôles

---

### 4️⃣ **MechanicDashboard.tsx**
❌ **Lignes 79-83** : Statistiques hardcodées
```typescript
const stats = [
  { label: "Interventions en cours", value: "12", ... },
  { label: "Véhicules en attente", value: "8", ... },
  { label: "Clients actifs", value: "45", ... },
  { label: "CA du mois", value: "28,5K €", ... },
];
```
✅ **Solution** : Calculer depuis les vraies tables

---

### 5️⃣ **UserMenu** avec données hardcodées
❌ **Partout** : `userName = "Duncan Cordier"`, `userEmail`, `userRole` hardcodés
✅ **Solution** : Charger depuis `user_profiles` + `auth.user`

---

### 6️⃣ **SystemMonitoring.tsx**
❌ **Lignes 104-111** : Données de performance générées aléatoirement
✅ **Solution** : Utiliser vraies métriques ou supprimer

---

## 🎯 **PLAN DE CORRECTION**

### **PHASE 1 : UserMenu universel** (PRIORITAIRE)
Tous les dashboards doivent charger les vraies données utilisateur :
- Nom depuis `user_profiles.name`
- Email depuis `auth.user.email`
- Rôle depuis `user_profiles.role`

### **PHASE 2 : Interventions réelles**
Connecter `MechanicManager` et `BodyworkManager` à Supabase :
- Créer table `interventions` ou `repairs`
- Charger les vraies interventions
- CRUD complet fonctionnel

### **PHASE 3 : Stats réelles**
Remplacer toutes les stats hardcodées par des calculs :
- Compter depuis les vraies tables
- Agrégations SQL
- Pas de valeurs fictives

### **PHASE 4 : Permissions réelles**
`AccessControlPanel` doit afficher les vrais rôles :
- Compter les utilisateurs par rôle
- Afficher les vraies permissions

---

## ✅ **CE QUI EST DÉJÀ BON**

- ✅ `VehiclesManager` : Connecté à Supabase
- ✅ `DriversManager` : Connecté à Supabase
- ✅ `ClientsManager` : Connecté à Supabase (via useClients)
- ✅ `MaintenanceManager` : Utilise vraies données depuis `interventions`
- ✅ `UserManagement` : Connecté à Supabase

---

## 🔧 **CORRECTIONS À APPLIQUER**

Je vais créer des correctifs pour chaque composant :

1. ✅ **UserMenu universel** → Charge toujours depuis Supabase
2. ✅ **MechanicManager** → Supprime données fictives, charge depuis DB
3. ✅ **BodyworkManager** → Supprime données fictives, charge depuis DB
4. ✅ **AccessControlPanel** → Calcule vrais compteurs
5. ✅ **MechanicDashboard** → Calcule vraies stats
6. ✅ **Tous les dashboards** → Même UserMenu partout

---

## 📂 **STRUCTURE DE DONNÉES REQUISE**

### **Table `interventions` ou `repairs`**
```sql
CREATE TABLE interventions (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  vehicle_id UUID REFERENCES vehicles(id),
  client_id UUID REFERENCES clients(id),
  type TEXT, -- 'mecanique', 'carrosserie', 'autre'
  description TEXT,
  pieces_requises TEXT,
  prix_pieces NUMERIC,
  taux_horaire NUMERIC,
  temps_estime NUMERIC,
  statut TEXT, -- 'en_attente', 'en_cours', 'termine'
  date_debut DATE,
  date_fin DATE,
  technicien TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

Cette table unifie mécanique ET carrosserie !

---

## 🚀 **PROCHAINES ÉTAPES**

1. ✅ Exécuter `FIX-URGENCE-RECURSION-NOW.sql` (FAIT EN PREMIER)
2. ✅ Appliquer les correctifs pour supprimer données fictives
3. ✅ Tester chaque type d'entreprise
4. ✅ Vérifier que tout fonctionne avec vraies données

---

**Prêt à nettoyer ? Je créer les correctifs maintenant ! 🧹**
