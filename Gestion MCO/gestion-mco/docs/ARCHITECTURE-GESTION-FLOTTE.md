# Architecture technique – Gestion de Flotte

Document de référence pour la **structure des données** et l’**arborescence UI** du type d’organisation « Gestion de Flotte ». Aucun détail de code métier, uniquement la structure globale pour retravailler la mise en forme sans casser la logique.

---

## 1. Schéma de données (Supabase / TypeScript)

### 1.1 Entités spécifiques à la flotte

| Entité | Table Supabase | Type TypeScript (DataContext) | Rôle |
|--------|----------------|------------------------------|------|
| **Véhicule** | `vehicles` | `Vehicle` | Fiche véhicule : identité, km, CT/VP, révisions, crédit (HT/TVA/mensualité), VIN, technique (pneus, huile, liquide). |
| **Chauffeur** | `drivers` | `Driver` | Fiche chauffeur : nom, prénom, statut, visites médicales, FCO, carte PRO. |
| **Intervention / Entretien** | `interventions` | `Intervention` | Ligne d’historique : date, lieu, type, description, coût, km, factures, catégorie, garage, HT/TVA, lien document facture. |
| **Assignation** | `driver_assignments` | `DriverAssignment` | Lien temporaire chauffeur ↔ véhicule (date début/fin, statut). |

### 1.2 Entités partagées (contexte organisation)

| Entité | Table Supabase | Rôle |
|--------|----------------|------|
| **Organisation** | `organizations` | Une org par flotte ; `type` = type d’organisation (ex. flotte). |
| **Membre** | `organization_members` | Accès utilisateur à une org (user_id, organization_id, role). |
| **Note** | `notes` | Notes optionnellement liées à un véhicule ou un chauffeur (`vehicle_id`, `driver_id`). |

### 1.3 Données « crédit » et « facture »

- **Crédit** : porté par le **véhicule** (pas de table dédiée). Colonnes sur `vehicles` :  
  `has_credit`, `credit_type`, `credit_amount_ht`, `credit_tva`, `credit_amount`, `credit_monthly_payment`, `credit_start_date`, `credit_end_date`, `credit_bank`.
- **Facture d’entretien** : liée à une **intervention**.  
  - Soit `interventions.factures` (JSONB, liste de pièces jointes).  
  - Soit `interventions.facture_document_path` (chemin Storage du scan).

### 1.4 Stockage fichiers

- **Bucket Storage** : `documents`.  
  Chemins typiques : `factures/{organization_id}/{intervention_id}/{filename}` pour les factures scannées.

---

## 2. Relations clés

```
organizations (1)
    │
    ├── organization_members (N)  → user_id → auth.users
    │
    ├── vehicles (N)
    │       │
    │       ├── [champs crédit en direct sur vehicles]
    │       └── interventions (N)  via interventions.vehicule_id = vehicles.id
    │               │
    │               ├── factures (JSONB) ou facture_document_path → Storage
    │               └── organization_id → organizations.id
    │
    ├── drivers (N)
    │
    ├── interventions (N)  ← organization_id, vehicule_id (FK véhicule)
    │
    ├── driver_assignments (N)  ← organization_id, vehicle_id, driver_id
    │
    └── notes (N)  ← optionnel vehicle_id, driver_id
```

Résumé des liens utiles pour la mise en forme :

- **Véhicule ↔ Crédit** : même table `vehicles` (colonnes crédit).
- **Véhicule ↔ Facture / Entretien** : une **intervention** a `vehicule_id` (+ optionnel `vehicle_immatriculation`, `vehicle_vin`). La facture est soit dans `interventions.factures`, soit dans Storage via `interventions.facture_document_path`.
- **Véhicule ↔ Chauffeur** : table **driver_assignments** (vehicle_id, driver_id, dates, status).

---

## 3. Arborescence UI (composants principaux)

Vue d’ensemble des composants qui **affichent** la gestion de flotte. Le **point d’entrée** est le `Dashboard`, qui affiche une vue selon `currentView`.

```
App
└── Dashboard  (src/components/Dashboard.tsx)
    │
    │  • Gère currentView (dashboard | vehicles | credits | drivers | documents | maintenance | …)
    │  • Sidebar / menu : catégories + setCurrentView(item.id)
    │  • Zone contenu : selon currentView, rend UN des composants ci‑dessous
    │
    ├── currentView === "dashboard"
    │   └── Contenu tableau de bord (stats, cartes État de la Flotte, boutons mobiles, AIAlertsDashboard)
    │
    ├── currentView === "vehicles"
    │   └── VehiclesManager  (src/components/VehiclesManager.tsx)
    │       │
    │       ├── Liste / cartes véhicules (données : vehicles depuis useData)
    │       ├── Détail véhicule (sheet/dialog) : fiche + VIN + lien rappel
    │       ├── Scanner Facture (dialog) → scan puis création intervention + mise à jour km
    │       └── VehicleMaintenanceHistory  (src/components/VehicleMaintenanceHistory.tsx)
    │           • Sheet : timeline des interventions du véhicule (icônes par category)
    │           • Données : interventions filtrées par vehicleId
    │
    ├── currentView === "credits"
    │   └── CreditsManager  (src/components/CreditsManager.tsx)
    │       • Données : vehicles (champs crédit)
    │
    ├── currentView === "drivers"
    │   └── DriversManager  (src/components/DriversManager.tsx)
    │       • Données : drivers, driverAssignments, vehicles
    │
    ├── currentView === "documents"
    │   └── DocumentsManager  (src/components/DocumentsManager.tsx)
    │       • Gestion documents (Storage / table documents si utilisée)
    │
    ├── currentView === "maintenance"
    │   └── MaintenanceManager  (src/components/MaintenanceManager.tsx)
    │       • Données : vehicles, interventions (alertes révision, etc.)
    │
    ├── currentView === "rapport-tva"
    │   └── TvaReport  (src/components/TvaReport.tsx)
    │       • Données : vehicles (creditTVA), interventions (tva_amount, date)
    │
    ├── currentView === "invoicing"
    │   └── InvoicingManager  (src/components/InvoicingManager.tsx)
    │
    ├── currentView === "statistics"
    │   └── StatisticsManager  (src/components/StatisticsManager.tsx)
    │
    └── … (planning, notes, techniciens, clients, tarifs, user-management, etc.)
```

### 3.1 Composants « flotte » à connaître pour la mise en forme

| Composant | Fichier | Données (useData / props) | Rôle affichage |
|-----------|---------|---------------------------|----------------|
| **Dashboard** | `Dashboard.tsx` | vehicles, drivers, interventions, organizationId | Menu + routage de vue + vue « dashboard ». |
| **VehiclesManager** | `VehiclesManager.tsx` | vehicles, interventions, addIntervention, updateVehicle, … | Liste véhicules, fiche détail, Scanner Facture, historique. |
| **VehicleMaintenanceHistory** | `VehicleMaintenanceHistory.tsx` | interventions (props), vehicleId, vehicleLabel, onOpenFactureDocument | Timeline entretiens par véhicule, ouverture facture scannée. |
| **CreditsManager** | `CreditsManager.tsx` | vehicles (champs crédit) | Vue crédits par véhicule. |
| **MaintenanceManager** | `MaintenanceManager.tsx` | vehicles, interventions | Vue maintenance / alertes. |
| **TvaReport** | `TvaReport.tsx` | vehicles, interventions | Rapport TVA (crédits + entretien) par mois. |

### 3.2 Données globales (contexte)

- **DataContext** (`src/contexts/DataContext.tsx`) : expose `vehicles`, `drivers`, `notes`, `interventions`, `driverAssignments`, `organizationId`, plus les actions (addVehicle, updateVehicle, addIntervention, etc.). C’est la source unique pour les écrans flotte.
- **Services** : `dataService` (`src/services/dataService.ts`) : appels Supabase (vehicles, drivers, interventions, driver_assignments, organizations, organization_members, notes).

---

## 4. Résumé

- **Entités flotte** : `vehicles`, `drivers`, `interventions`, `driver_assignments`. Crédit = colonnes sur `vehicles`. Facture = sur `interventions` (factures + facture_document_path).
- **Relations** : Organisation → Véhicules / Chauffeurs / Interventions / Assignations. Véhicule ↔ Intervention (vehicule_id). Véhicule ↔ Chauffeur via driver_assignments.
- **UI** : `Dashboard` pilote la vue ; `VehiclesManager`, `CreditsManager`, `MaintenanceManager`, `TvaReport`, `VehicleMaintenanceHistory` sont les composants principaux d’affichage de la gestion de flotte.

En modifiant uniquement la mise en forme (layout, styles, structure JSX de ces composants sans toucher aux appels `useData()`, aux props de données et aux handlers qui appellent le DataContext/dataService), on évite de casser la logique métier.
