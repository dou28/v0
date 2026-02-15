# Système d'Historique des Assignations Chauffeurs-Véhicules

## Vue d'ensemble

Un système complet a été mis en place pour suivre l'historique des assignations entre chauffeurs et véhicules. Ce système permet de voir:
- Le chauffeur actuellement assigné à un véhicule avec toutes ses informations
- L'historique complet des assignations passées avec les dates de début et fin

## 📋 Fichiers modifiés

### 1. `driver-assignments-table.sql` (NOUVEAU)
Script SQL pour créer la table `driver_assignments` dans Supabase.

**⚠️ ACTION REQUISE**: Vous devez exécuter ce script dans votre base Supabase:
1. Ouvrez le SQL Editor dans Supabase
2. Copiez tout le contenu de `driver-assignments-table.sql`
3. Exécutez le script
4. Vérifiez que la table a été créée avec succès

### 2. `src/contexts/DataContext.tsx`
- Ajout de l'interface `DriverAssignment`
- Ajout de l'état `driverAssignments`
- Chargement automatique des assignations depuis Supabase
- Fonction `getVehicleAssignmentHistory(vehicleId)` pour récupérer l'historique

### 3. `src/components/VehiclesManager.tsx`
- Ajout de l'import `Phone` et `Mail` depuis lucide-react
- Fonction `getAssignedDriver()` pour trouver le chauffeur assigné
- Affichage enrichi du chauffeur avec:
  - Nom et prénom
  - Téléphone
  - Email
  - Statut (badge coloré)
- Section "Historique des assignations" affichant:
  - Liste chronologique des assignations
  - Dates de début et fin
  - Statut (assigné/désassigné)
  - Notes optionnelles

### 4. `src/components/MaintenanceManager.tsx`
- Ajout de "PNEU MALIN" et "JUPITER PNEU" dans la liste des lieux

## 🔧 Structure de la table driver_assignments

```sql
CREATE TABLE driver_assignments (
  id uuid PRIMARY KEY,
  organization_id uuid REFERENCES organizations(id),
  vehicle_id uuid REFERENCES vehicles(id),
  driver_id uuid REFERENCES drivers(id),
  vehicle_immatriculation text,  -- Cache pour affichage
  driver_name text,              -- Cache pour affichage
  assignment_date timestamp,     -- Date de début
  unassignment_date timestamp,   -- Date de fin (null = toujours assigné)
  status text,                   -- 'assigned' ou 'unassigned'
  notes text,                    -- Notes optionnelles
  created_at timestamp,
  updated_at timestamp
);
```

## 📊 Comment ça fonctionne

### Affichage actuel
Quand vous ouvrez la fiche d'un véhicule, vous verrez:

1. **Carte "Chauffeur assigné"** (en haut à gauche):
   - Si un chauffeur est assigné:
     - Nom complet
     - Téléphone (icône 📞)
     - Email (icône ✉️)
     - Badge de statut coloré
   - Si aucun chauffeur: "Non assigné"

2. **Section "Historique des assignations"** (avant l'historique des interventions):
   - Liste de toutes les assignations passées et actuelles
   - Chaque entrée montre:
     - Badge "Assigné" (vert) ou "Désassigné" (gris)
     - Nom du chauffeur
     - Date de début
     - Date de fin (si applicable)
     - Notes (si présentes)

### Création manuelle d'un historique

Pour créer manuellement un enregistrement d'historique dans Supabase:

```sql
-- Exemple: Assigner le chauffeur "Jean Dupont" au véhicule "AB-123-CD"
INSERT INTO driver_assignments (
  organization_id,
  vehicle_id,
  driver_id,
  vehicle_immatriculation,
  driver_name,
  assignment_date,
  status
) VALUES (
  'votre-organization-id',
  'id-du-vehicule',
  'id-du-chauffeur',
  'AB-123-CD',
  'Jean Dupont',
  '2024-01-15 09:00:00+00',
  'assigned'
);

-- Pour marquer comme désassigné plus tard:
UPDATE driver_assignments
SET
  unassignment_date = '2024-06-30 17:00:00+00',
  status = 'unassigned',
  notes = 'Fin de contrat'
WHERE id = 'id-de-l-assignation';
```

## 🔄 Synchronisation automatique (À implémenter)

### Option 1: Trigger automatique
Créer un trigger qui enregistre automatiquement dans `driver_assignments` quand:
- Un chauffeur est assigné à un véhicule (`drivers.vehicule` est modifié)
- Un véhicule est assigné à un chauffeur (`vehicles.chauffeur` est modifié)

### Option 2: Fonction dans l'UI
Ajouter un bouton "Assigner un chauffeur" dans la fiche véhicule qui:
1. Met à jour `vehicles.chauffeur`
2. Met à jour `drivers.vehicule`
3. Crée une entrée dans `driver_assignments`
4. Ferme l'ancienne assignation si elle existe

## 🎨 Personnalisation

### Modifier l'affichage du statut
Dans `VehiclesManager.tsx`, ligne ~1534-1540:

```typescript
<Badge variant={
  assignedDriver.statut === "Disponible" ? "default" :
  assignedDriver.statut === "En route" ? "secondary" :
  assignedDriver.statut === "En congé" ? "outline" : "destructive"
}>
```

### Ajouter des champs à l'historique
1. Modifiez la table SQL avec `ALTER TABLE`
2. Mettez à jour l'interface `DriverAssignment` dans `DataContext.tsx`
3. Ajoutez les champs dans l'affichage (`VehiclesManager.tsx`)

## ⚠️ Points d'attention

1. **La table doit être créée** avant d'utiliser l'application, sinon les requêtes échoueront
2. **Les RLS sont activés** - assurez-vous que les utilisateurs ont les bonnes permissions
3. **Les données sont en cache** - `vehicle_immatriculation` et `driver_name` sont dupliqués pour performance
4. **L'historique n'est pas encore automatique** - il faut manuellement créer les entrées pour l'instant

## 📝 TODO pour compléter le système

- [ ] Créer une fonction/trigger pour enregistrer automatiquement les changements
- [ ] Ajouter un bouton "Assigner un chauffeur" dans la fiche véhicule
- [ ] Ajouter un bouton "Voir l'historique" dans la fiche chauffeur
- [ ] Créer une vue "Assignations actuelles" dans le dashboard
- [ ] Ajouter des notifications lors des changements d'assignation
- [ ] Créer un rapport Excel des assignations par période
