# STRUCTURE_APPLICATION.md
## Application de Gestion de Planning - Clone ClicRDV

---

# 1. AUDIT DE L'INTERFACE (UI)

## 1.1 Architecture des Pages

### Page Planning (Vue principale)
- **Header supérieur fixe** : Logo ClicRDV, Barre de recherche clients, Icônes Menu/Recherche
- **Barre de navigation secondaire** : Onglets [Calendrier | Liste], Date du jour avec flèches de navigation
- **Zone centrale** : Grille horaire multi-colonnes (une colonne = un employé/agenda)
- **Footer** : Compteur de RDV par employé ("X RDV")

### Page Liste (Vue alternative)
- **Tableau listant les RDV** avec colonnes : HORAIRE, PRO, FICHE CLIENT, EMAIL, TÉLÉPHONE, MOTIF, PRIX, NOTE, STATUT
- **Actions** : Impression, Configuration de la liste

### Page Accueil/Paramètres
- **Section "Informations du compte"** : Nom entreprise, Adresse, Téléphone, Bouton Modifier
- **Section "Prise de rendez-vous"** : Statut (Activé/Désactivé), URL publique, Bouton Copier
- **Section "Actions rapides"** : Agendas (Ajouter/Voir), Prestations (Ajouter/Voir), Accès (Ajouter/Voir)
- **Section "Paramétrage des notifications"** : Rappels SMS

### Sidebar latérale (Menu déroulant)
- **Icônes de navigation** : Calendrier, Liste, Globe (Internet), Utilisateur (Profil)
- **Mini-calendrier mensuel** cliquable
- **Liste "Mes Agendas"** avec checkboxes pour afficher/masquer chaque employé
- **Logo ClicRDV** en bas

### Menu utilisateur (dropdown)
- Email utilisateur
- Assistance
- Gestion des profils
- Mon abonnement
- Mes factures
- Visibilité internet
- Statistiques
- Recharger les données
- Gestion des cookies
- Se déconnecter

---

## 1.2 Composants UI Détaillés

### Header Principal
```
┌─────────────────────────────────────────────────────────────┐
│ [Calendrier] [Liste]     Le [date]        [🔍] [☰ Menu]    │
└─────────────────────────────────────────────────────────────┘
```

### Grille de Planning
```
┌───────┬──────────┬──────────┬──────────┬──────────┐
│ Heure │ Employé1 │ Employé2 │ Employé3 │ ...      │
│       │ [Notes]  │ [Notes]  │ [Notes]  │          │
│       │ [06h-19h]│ [06h-19h]│ [06h-19h]│          │
├───────┼──────────┼──────────┼──────────┼──────────┤
│ 5h    │          │          │          │          │
│ 6h    │ ████████ │ ████████ │ ████████ │          │
│ 7h    │ [RDV]    │ [RDV]    │          │          │
│ ...   │          │          │          │          │
│ 19h   │          │          │          │          │
├───────┼──────────┼──────────┼──────────┼──────────┤
│       │ X RDV    │ X RDV    │ X RDV    │ X RDV    │
└───────┴──────────┴──────────┴──────────┴──────────┘
```

### Modale Création/Édition de RDV
```
┌─────────────────────────────────────────────────────────┐
│ Rendez-vous le [date] [📅] à [HH:mm]              [X]   │
├─────────────────────────────────────────────────────────┤
│ ┌─────────────────────┐  ┌─────────────────────────┐   │
│ │ Choisir fiche client│  │ Rendez-vous       [🖨️] │   │
│ │                     │  │                         │   │
│ │ Avec                │  │ Pour: [Dropdown]        │   │
│ │ [Recherche nom...] │  │ Infos RDV: [Textarea]   │   │
│ │                     │  │ Agenda: [Dropdown]      │   │
│ │ + Ajouter fiche     │  │ Rappel SMS: [Checkbox]  │   │
│ │                     │  │ Marquer comme: [Select] │   │
│ └─────────────────────┘  └─────────────────────────┘   │
│              [VALIDER]    [ANNULER]                     │
└─────────────────────────────────────────────────────────┘
```

### Modale Fiche Client
```
┌─────────────────────────────────────────────────────────┐
│ Fiche client                                [📝] [🗑️]   │
├─────────────────────────────────────────────────────────┤
│ Nom: [____________]        Prénom: [____________]       │
│ PMR: [NON ▾]               PLANNING: [__________]       │
│ Code: [____________]       Tél. portable: [_________]   │
│ Tél. fixe: [__________]    Email: [________________]    │
│ Infos fiche client: [________________________________]  │
├─────────────────────────────────────────────────────────┤
│ Statistiques:                                           │
│ Venu à: 95% (339/356)    Dernier RDV: Aujourd'hui      │
│ Prochain RDV: [date]     Total dépensé: 0 €            │
│                                                         │
│ [Voir les statistiques »] [Voir ses rdv »]             │
└─────────────────────────────────────────────────────────┘
```

### Modale Édition Événement (Absence/Ouverture/Note)
```
┌─────────────────────────────────────────────────────────┐
│ Éditer un événement                                     │
│ [Absence] [Ouverture] [Note]                           │
├─────────────────────────────────────────────────────────┤
│ Agenda: [Dropdown employé]                              │
│ Horaires et récurrence:                                 │
│ Du [date] au [date]  De [HH:mm] à [HH:mm]              │
│ [Jour entier]                                          │
│ ☐ Récurrence: Toutes les [X] [semaine ▾]              │
│   Le: ☐Lun ☐Mar ☐Mer ☐Jeu ☐Ven ☐Sam ☐Dim            │
│   Se termine: ○Jamais ○Après [X] rép. ○Jusqu'au [date]│
│ Autres informations:                                    │
│ Motif: [____________] [🎨 Couleur]                     │
│              [Valider]    [Annuler]                     │
└─────────────────────────────────────────────────────────┘
```

### Menu Contextuel RDV (clic droit)
- Mémoriser ce rendez-vous
- Supprimer
- ---
- Copier le rdv mémorisé
- Déplacer le rdv mémorisé

---

# 2. DESIGN SYSTEM

## 2.1 Palette de Couleurs (HEX)

### Couleurs Primaires
| Usage | Couleur | HEX |
|-------|---------|-----|
| Header/Navigation | Bleu ClicRDV | `#274869` |
| Texte principal | Bleu-gris foncé | `#365E80` |
| Fond principal | Gris très clair | `#F3F3F3` |
| Fond secondaire | Bleu très pâle | `#EAF4F8` |
| Bordures | Gris moyen | `#DCDCDC` |

### Couleurs des Colonnes Employés (Background horaires ouverture)
| Employé | Couleur | HEX |
|---------|---------|-----|
| Cordier Emmanuelle | Jaune pâle | `#FFEBB8` |
| DUNCAN | Rouge/Orange pâle | `#FFE3DF` |
| Mauricette | Jaune doux | `#F5E6B8` |
| Laurine | Rose pâle | `#F8DFFF` |
| Modeste | Rose/Mauve | `#F8DFFF` |
| MOI | Violet pâle | `#E8DFFF` |
| A REPARTIR | Violet | `#D8CFFF` |

### Couleurs des Statuts RDV
| Statut | Couleur | HEX |
|--------|---------|-----|
| Venu (V) | Vert vif | `#55FFAA` |
| Pas venu | Rouge | `#FF290B` |
| En attente | Orange | `#FF570B` |
| A venir | Bleu | `#4A90D9` |

### Boutons de Plages Horaires
| Type | Couleur | HEX |
|------|---------|-----|
| Horaire normal | Bleu clair | `#5BBDDF` |
| Horaire personnalisé | Orange | `#D56A00` |
| Horaire alerte | Rouge | `#FF290B` |

### Boutons d'Action
| Type | Background | HEX |
|------|------------|-----|
| Valider/Primary | Bleu ClicRDV | `#274869` |
| Annuler/Secondary | Blanc bordure grise | `#FFFFFF` |
| Destructif | Rouge | `#E74C3C` |

## 2.2 Typographie

### Police Principale
- **Famille** : Arial, Helvetica, sans-serif (système)
- **Alternative** : Roboto (Google Fonts) pour version moderne

### Hiérarchie
| Élément | Taille | Poids | Couleur |
|---------|--------|-------|---------|
| Titre page | 18px | Bold | `#274869` |
| Nom employé (header) | 12px | Normal | `#365E80` |
| Heure colonne | 11px | Normal | `#666666` |
| RDV dans grille | 11px | Normal | `#333333` |
| Bouton | 13px | Bold | Variable |

## 2.3 Espacements

### Grid System
- **Largeur colonne employé** : flexible, min 60px
- **Hauteur ligne horaire** : 60px (1h = 60px, permet 5min = 5px)
- **Padding cellules** : 2px 4px
- **Gap entre colonnes** : 1px (bordure)

### Composants
- **Padding boutons** : 8px 16px
- **Padding modales** : 20px
- **Margin sections** : 16px
- **Border-radius** : 4px (boutons), 8px (modales)

## 2.4 Icônes

Utiliser **Lucide Icons** ou **FontAwesome** :
- 📅 Calendrier
- 📋 Liste
- 🔍 Recherche
- ☰ Menu hamburger
- ✏️ Éditer
- 🗑️ Supprimer
- 🖨️ Imprimer
- ➡️ Flèche navigation
- ✕ Fermer
- + Ajouter
- ✓ Valider/Coché

---

# 3. LOGIQUE DES FONCTIONS (UX)

## 3.1 Navigation Temporelle

### Changement de Date
1. **Bouton "Aujourd'hui"** : Ramène à la date du jour
2. **Flèches ◄ ►** : Navigation jour par jour
3. **Mini-calendrier** : Clic sur une date = affichage de ce jour
4. **Scroll horizontal** : Non applicable (colonnes = employés)

### Vues Disponibles
- **Vue Jour** (défaut) : Un jour, tous les employés en colonnes
- **Vue Liste** : Tableau chronologique des RDV du jour

## 3.2 Gestion des Rendez-vous

### Création de RDV
1. **Clic sur cellule vide** dans la grille
2. Ouverture modale avec date/heure pré-remplies
3. Sélection client (recherche autocomplete)
4. Sélection prestation
5. Sélection agenda (employé)
6. Options: Rappel SMS, Notes
7. Validation

### Modification de RDV
1. **Clic sur RDV existant** dans la grille
2. Modale d'édition avec données pré-remplies
3. Modification des champs souhaités
4. Validation ou Annulation

### Suppression de RDV
1. **Clic droit** sur RDV → Menu contextuel → "Supprimer"
2. Confirmation demandée
3. Suppression définitive

## 3.3 FONCTION SPÉCIFIQUE : Copier-Coller entre Colonnes

### Mécanisme de Copie de RDV (Emmanuelle → Duncan)

#### Étape 1 : Mémorisation
1. L'utilisateur **clique droit** sur un RDV dans la colonne "Cordier Emmanuelle"
2. Menu contextuel apparaît
3. Sélectionne **"Mémoriser ce rendez-vous"**
4. Le RDV est stocké temporairement en mémoire (localStorage ou state)
5. Indicateur visuel : "Cliquer pour copier-coller" apparaît dans l'interface

#### Étape 2 : Collage (Copie)
1. L'utilisateur **navigue vers la colonne cible** (ex: "DUNCAN")
2. **Clique droit** sur la cellule horaire souhaitée
3. Menu contextuel affiche **"Copier le rdv mémorisé"**
4. Sélectionne cette option

#### Étape 3 : Résultat
- Un **NOUVEAU RDV** est créé avec :
  - Même client
  - Même prestation/motif
  - Même durée
  - **NOUVEL agenda** (Duncan au lieu d'Emmanuelle)
  - **Même date, même heure** (ou heure de la cellule cliquée)
- Le RDV original **reste inchangé** dans la colonne Emmanuelle

#### Alternative : Déplacement
- Option **"Déplacer le rdv mémorisé"** : 
  - Crée le nouveau RDV dans la colonne cible
  - **Supprime** le RDV original

### Implémentation Technique
```javascript
// State global pour RDV mémorisé
let memorizedAppointment = null;

// Mémoriser
function memorizeAppointment(appointmentId) {
  memorizedAppointment = appointments.find(a => a.id === appointmentId);
  showNotification("RDV mémorisé. Cliquez pour copier-coller.");
}

// Copier
function copyAppointment(targetEmployeeId, targetDateTime) {
  if (!memorizedAppointment) return;
  
  const newAppointment = {
    ...memorizedAppointment,
    id: generateNewId(),
    employee_id: targetEmployeeId,
    datetime: targetDateTime || memorizedAppointment.datetime
  };
  
  appointments.push(newAppointment);
  saveToDatabase(newAppointment);
  refreshCalendar();
}

// Déplacer
function moveAppointment(targetEmployeeId, targetDateTime) {
  copyAppointment(targetEmployeeId, targetDateTime);
  deleteAppointment(memorizedAppointment.id);
  memorizedAppointment = null;
}
```

## 3.4 Gestion des Horaires d'Ouverture

### Configuration par Employé
- Chaque employé a ses propres plages horaires
- Zones colorées = heures d'ouverture (disponibles)
- Zones blanches = fermé (non disponible)
- Boutons colorés en haut de colonne indiquent les horaires (ex: "06h-19h")

### Création d'Absence/Congés
1. Clic sur bouton "Notes" ou zone horaire
2. Modale "Éditer un événement"
3. Onglet "Absence"
4. Configuration dates/heures + récurrence
5. Motif et couleur personnalisables

---

# 4. ARCHITECTURE SUPABASE

## 4.1 Schéma de Base de Données

### Table `organizations`
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  phone VARCHAR(50),
  email VARCHAR(255),
  public_url VARCHAR(255) UNIQUE,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Table `employees` (Agendas)
```sql
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(50),
  color VARCHAR(7) DEFAULT '#FFFFFF', -- Couleur de colonne HEX
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_employees_org ON employees(organization_id);
```

### Table `clients`
```sql
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  last_name VARCHAR(255) NOT NULL,
  first_name VARCHAR(255),
  phone_mobile VARCHAR(50),
  phone_fixed VARCHAR(50),
  email VARCHAR(255),
  notes TEXT,
  is_pmr BOOLEAN DEFAULT false, -- Personne à Mobilité Réduite
  planning_notes TEXT,
  code VARCHAR(50),
  custom_fields JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_clients_org ON clients(organization_id);
CREATE INDEX idx_clients_name ON clients(organization_id, last_name);
```

### Table `services` (Prestations)
```sql
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  duration_minutes INTEGER DEFAULT 30,
  price DECIMAL(10,2) DEFAULT 0,
  color VARCHAR(7) DEFAULT '#4A90D9',
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_services_org ON services(organization_id);
```

### Table `appointments`
```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  service_id UUID REFERENCES services(id) ON DELETE SET NULL,
  
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  
  status VARCHAR(20) DEFAULT 'scheduled', -- scheduled, completed, no_show, waiting
  notes TEXT,
  
  sms_reminder_sent BOOLEAN DEFAULT false,
  sms_reminder_at TIMESTAMPTZ,
  
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appointments_employee_date ON appointments(employee_id, start_datetime);
CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_org_date ON appointments(organization_id, start_datetime);
```

### Table `schedules` (Horaires d'ouverture)
```sql
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL, -- 0=Dimanche, 1=Lundi, ...
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_recurring BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_schedules_employee ON schedules(employee_id);
```

### Table `absences` (Congés/Indisponibilités)
```sql
CREATE TABLE absences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  reason VARCHAR(255),
  color VARCHAR(7) DEFAULT '#FF290B',
  is_all_day BOOLEAN DEFAULT false,
  recurrence_rule TEXT, -- Format iCal RRULE
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_absences_employee_date ON absences(employee_id, start_datetime);
```

### Table `users` (Accès administrateurs)
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  role VARCHAR(50) DEFAULT 'staff', -- admin, staff, readonly
  employee_id UUID REFERENCES employees(id),
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 4.2 Row Level Security (RLS)
```sql
-- Activer RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Policies (exemple pour appointments)
CREATE POLICY "Users can view their organization's appointments"
  ON appointments FOR SELECT
  USING (organization_id = auth.jwt() ->> 'organization_id');

CREATE POLICY "Users can insert appointments in their organization"
  ON appointments FOR INSERT
  WITH CHECK (organization_id = auth.jwt() ->> 'organization_id');

CREATE POLICY "Users can update their organization's appointments"
  ON appointments FOR UPDATE
  USING (organization_id = auth.jwt() ->> 'organization_id');
```

## 4.3 Fonctions et Triggers
```sql
-- Mise à jour automatique de updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_appointments_updated
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Fonction pour récupérer les RDV d'une journée
CREATE OR REPLACE FUNCTION get_daily_appointments(
  p_organization_id UUID,
  p_date DATE
)
RETURNS TABLE (
  appointment_id UUID,
  employee_id UUID,
  employee_name VARCHAR,
  client_name TEXT,
  service_name VARCHAR,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  status VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.employee_id,
    e.name,
    CONCAT(c.first_name, ' ', c.last_name),
    s.name,
    a.start_datetime,
    a.end_datetime,
    a.status
  FROM appointments a
  JOIN employees e ON a.employee_id = e.id
  LEFT JOIN clients c ON a.client_id = c.id
  LEFT JOIN services s ON a.service_id = s.id
  WHERE a.organization_id = p_organization_id
    AND DATE(a.start_datetime) = p_date
  ORDER BY a.start_datetime, e.sort_order;
END;
$$ LANGUAGE plpgsql;
```

---

# 5. INSTRUCTIONS CURSOR

## 5.1 Configuration Projet

### Stack Technique Recommandé
```json
{
  "framework": "Next.js 14+ (App Router)",
  "language": "TypeScript",
  "styling": "Tailwind CSS",
  "database": "Supabase (PostgreSQL)",
  "auth": "Supabase Auth",
  "state": "Zustand ou React Context",
  "ui_components": "shadcn/ui",
  "icons": "Lucide Icons",
  "date_handling": "date-fns"
}
```

### Structure des Dossiers
```
/app
  /dashboard
    /planning     → Page planning principal
    /list         → Page vue liste
    /settings     → Paramètres
    /clients      → Gestion clients
  /api
    /appointments
    /clients
    /employees
/components
  /calendar
    CalendarGrid.tsx
    TimeColumn.tsx
    EmployeeColumn.tsx
    AppointmentCard.tsx
  /modals
    AppointmentModal.tsx
    ClientModal.tsx
    EventModal.tsx
  /sidebar
    Sidebar.tsx
    MiniCalendar.tsx
    AgendaList.tsx
  /ui             → Composants shadcn/ui
/lib
  /supabase       → Client Supabase
  /utils          → Helpers dates, formatage
  /hooks          → Hooks personnalisés
/types
  index.ts        → Types TypeScript
```

## 5.2 Règles de Style Cursor

### Couleurs (tailwind.config.js)
```javascript
theme: {
  extend: {
    colors: {
      clicrdv: {
        primary: '#274869',
        secondary: '#365E80',
        bg: '#F3F3F3',
        card: '#EAF4F8',
        border: '#DCDCDC',
      },
      status: {
        done: '#55FFAA',
        missed: '#FF290B',
        waiting: '#FF570B',
        upcoming: '#4A90D9',
      }
    }
  }
}
```

### Classes Communes
```css
/* Header */
.header-nav { @apply bg-clicrdv-primary text-white h-12 flex items-center px-4; }

/* Grille Planning */
.calendar-grid { @apply grid border border-clicrdv-border; }
.time-column { @apply w-12 text-xs text-gray-500 text-right pr-2; }
.employee-column { @apply min-w-[80px] border-l border-clicrdv-border; }

/* Cartes RDV */
.appointment-card { @apply absolute text-xs p-1 rounded overflow-hidden cursor-pointer; }
.appointment-card:hover { @apply ring-2 ring-clicrdv-primary; }

/* Modales */
.modal-overlay { @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50; }
.modal-content { @apply bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto; }

/* Boutons */
.btn-primary { @apply bg-clicrdv-primary text-white px-4 py-2 rounded hover:bg-clicrdv-secondary; }
.btn-secondary { @apply bg-white border border-gray-300 px-4 py-2 rounded hover:bg-gray-50; }
```

## 5.3 Comportements à Implémenter

### Planning
1. [ ] Affichage grille horaire 5h-21h par défaut
2. [ ] Colonnes dynamiques selon employés actifs
3. [ ] Drag & drop pour déplacer RDV
4. [ ] Resize pour modifier durée
5. [ ] Double-clic = créer RDV
6. [ ] Clic droit = menu contextuel
7. [ ] Scroll vertical fluide
8. [ ] Indicateur heure actuelle (ligne rouge)

### Modales
1. [ ] Fermeture avec Escape ou clic extérieur
2. [ ] Validation avec Enter
3. [ ] Autocomplete clients (recherche temps réel)
4. [ ] Date picker avec mini-calendrier
5. [ ] Time picker par intervalles de 5 minutes

### Mémorisation RDV
1. [ ] Store global pour RDV mémorisé
2. [ ] Indicateur visuel quand RDV mémorisé
3. [ ] Menu contextuel adaptatif (copier/coller disponible)
4. [ ] Confirmation avant écrasement si collision

### Responsive
1. [ ] Sidebar collapsible sur mobile
2. [ ] Vue liste prioritaire sur petits écrans
3. [ ] Modales fullscreen sur mobile

## 5.4 Checklist de Développement
```markdown
### Phase 1 : Infrastructure
- [ ] Setup Next.js + TypeScript
- [ ] Configuration Supabase
- [ ] Création tables DB
- [ ] Auth basique

### Phase 2 : Composants UI
- [ ] Layout principal (Header + Sidebar)
- [ ] Grille planning vide
- [ ] Mini-calendrier
- [ ] Liste des agendas

### Phase 3 : Fonctionnalités Core
- [ ] CRUD Appointments
- [ ] CRUD Clients
- [ ] CRUD Employees
- [ ] Navigation dates

### Phase 4 : Features Avancées
- [ ] Copier/Coller RDV
- [ ] Récurrence absences
- [ ] Rappels SMS (mock)
- [ ] Export/Import

### Phase 5 : Polish
- [ ] Animations transitions
- [ ] Feedback utilisateur (toasts)
- [ ] Gestion erreurs
- [ ] Tests
```

---

# 6. DONNÉES DE TEST (Seeds)

## Employés par défaut
```sql
INSERT INTO employees (name, short_name, color, sort_order) VALUES
('Cordier Emmanuelle', 'Cordier', '#FFEBB8', 1),
('DUNCAN', 'DUNC', '#FFE3DF', 2),
('Mauricette', 'Mauric', '#F5E6B8', 3),
('Laurine', 'Laurine', '#F8DFFF', 4),
('Modeste', 'Modes', '#F8DFFF', 5),
('IBRAHIM', 'IBRAHI', '#FFFFFF', 6),
('MARC', 'MARC', '#FFFFFF', 7),
('PHILIPPE', 'PHILIP', '#FFFFFF', 8),
('MOI', 'MOI', '#E8DFFF', 9),
('A REPARTIR', 'A REP', '#D8CFFF', 10);
```

## Services par défaut
```sql
INSERT INTO services (name, duration_minutes, price) VALUES
('TRAJET', 30, 0),
('Consultation', 60, 50),
('Suivi', 30, 30);
```

---

*Document généré pour reconstruction identique du site ClicRDV.*
*Version: 1.0 - Structure uniquement, aucune donnée client.*

# 7. DÉTAIL EXHAUSTIF DES PAGES SECONDAIRES

## 7.1 Page AGENDAS (Employés)

### Onglets disponibles
- **AGENDAS** : Liste des agendas/employés
- **CATÉGORIES D'AGENDAS** : Regroupement logique des agendas

### Liste des Agendas
| Colonne | Type | Description |
|---------|------|-------------|
| Couleur | Indicateur visuel | Barre colorée à gauche |
| Photo | Image | Avatar de l'employé |
| Nom | Texte | Nom complet de l'agenda |
| Visible en ligne | Texte | "Oui" ou "Non" |
| ID | Numérique | Identifiant unique |
| Actions | Icônes | ⚙️ Paramètres, 🗑️ Supprimer |

### Formulaire de création/édition d'Agenda

#### Section 1 : Nom de l'agenda
| Champ | Type | Obligatoire | Validation | Description |
|-------|------|-------------|------------|-------------|
| Nom | input text | ✅ | max 255 chars | Nom complet affiché |
| Visible sur internet | toggle | ❌ | boolean | Affichage public |
| Couleur | color picker | ❌ | HEX | Couleur de la colonne |
| Image | file upload | ❌ | image/* | Photo de profil |
| Description | textarea | ❌ | max 500 chars | Description publique |

#### Section 2 : Prestations associées
| Champ | Type | Description |
|-------|------|-------------|
| Liste des prestations | multi-select checkbox | Cocher les prestations que cet agenda peut effectuer |

#### Section 3 : Accès à l'agenda
| Champ | Type | Description |
|-------|------|-------------|
| Utilisateurs associés | multi-select | Quels utilisateurs peuvent gérer cet agenda |

#### Section 4 : Paramètres de réservation
| Champ | Type | Options/Validation | Description |
|-------|------|-------------------|-------------|
| Au plus tard, prise RDV | radio | "au dernier moment" / "personnaliser" | Délai minimum avant RDV |
| └─ Délai personnalisé | input number + select | [X] [Minutes/Heures/Jours] | Si personnalisé |
| Au plus tôt, prise RDV | input number + select | [X] [Jours/Semaines/Mois] à l'avance | Délai maximum anticipation |
| Délai entre deux RDV | radio | "pas de délai" / "personnaliser" | Espacement RDV même client |
| └─ Délai personnalisé | input number + select | [X] [Minutes/Heures/Jours] | Si personnalisé |
| Modification/Annulation | radio | "au dernier moment" / "personnaliser" | Délai modification par client |
| └─ Délai personnalisé | input number + select | [X] [Jours] avant le RDV | Si personnalisé |
| Intervalle proposition RDV | input number | min: 5, max: 60 | X minutes entre créneaux |
| Proposition des RDV | radio | "dès que possible" / "alignés sur l'heure pile" / "alignés sur l'heure pile +" | Mode d'affichage créneaux |
| Alertes Surbooking | toggle | boolean | Notification si conflit |
| Alertes Nouveau RDV | toggle | boolean | Notification nouveau RDV |

#### Section 5 : Adresse
| Champ | Type | Obligatoire | Validation | Description |
|-------|------|-------------|------------|-------------|
| Adresse | input text | ❌ | max 255 chars | N° et voie |
| Code Postal | input text | ❌ | 5 digits (FR) | Code postal |
| Ville | input text | ❌ | max 100 chars | Ville |
| Géolocalisation latitude | input number | ❌ | -90 to 90 | Coordonnée GPS |
| Géolocalisation longitude | input number | ❌ | -180 to 180 | Coordonnée GPS |
| Téléphone | input tel | ❌ | format tel | Numéro de contact |

---

## 7.2 Page PRESTATIONS (Services)

### Onglets disponibles
- **PRESTATIONS** : Liste des services
- **CATÉGORIES DE PRESTATIONS** : Regroupement des services
- **FORFAITS** : Packages de prestations

### Liste des Prestations
| Colonne | Type | Description |
|---------|------|-------------|
| Couleur | Indicateur | Barre colorée |
| Photo | Image | Image du service |
| Nom | Texte | Nom de la prestation |
| Id client | Texte | Code interne optionnel |
| Prix | Montant | Prix en € |
| Durée | Durée | En minutes |
| Visible en ligne | Texte | "Oui" ou "Non" |
| ID | Numérique | Identifiant unique |
| Actions | Icônes | ⚙️ Paramètres, 🗑️ Supprimer |

### Formulaire de création/édition de Prestation

#### Section 1 : Nom de la prestation
| Champ | Type | Obligatoire | Validation | Description |
|-------|------|-------------|------------|-------------|
| Nom | input text | ✅ | max 255 chars | Nom complet |
| Visible sur internet | toggle | ❌ | boolean | Affichage public |
| Catégorie | select dropdown | ❌ | liste catégories | Regroupement |
| Couleur | color picker | ❌ | HEX | Couleur du RDV |
| Id client | input text | ❌ | max 50 chars | Code interne |
| Abréviation | input text | ❌ | max 10 chars | Code court |
| Image | file upload | ❌ | image/* | Photo du service |
| Description | textarea | ❌ | max 500 chars | Description publique |

#### Section 2 : Agendas associés
| Champ | Type | Description |
|-------|------|-------------|
| Liste des agendas | multi-select checkbox | Quels agendas peuvent effectuer cette prestation |

#### Section 3 : Paramètres de réservation
| Champ | Type | Options | Description |
|-------|------|---------|-------------|
| Durée | input number + select | [X] [Minutes] | Durée par défaut |
| Prix | input number | décimal, 2 décimales | Prix en € |
| Prix variable | toggle | boolean | Permettre modification prix |

---

## 7.3 Page ACCÈS (Utilisateurs)

### Onglets disponibles
- **ACCÈS** : Comptes utilisateurs internes
- **CODE D'ACCÈS** : Codes de connexion simplifiés

### Liste des Accès
| Colonne | Type | Description |
|---------|------|-------------|
| Checkbox | Sélection | Sélection multiple |
| Prénom | Texte | Prénom utilisateur |
| Nom | Texte | Nom de famille |
| Email | Email | Adresse de connexion |
| Rôle | Badge | "admin" ou vide |
| Actions | Icônes | ⚙️ Paramètres, 🗑️ Supprimer |

### Filtres disponibles
| Filtre | Type | Options |
|--------|------|---------|
| Type d'affichage | select | "Afficher les agendas" |
| Action sur la sélection | select | "Associer aux agendas (X/Y)" |
| Recherche | input text | Recherche par nom/email |

### Formulaire de création/édition d'Accès

#### Section 1 : Informations
| Champ | Type | Obligatoire | Validation | Description |
|-------|------|-------------|------------|-------------|
| Prénom | input text | ✅ | max 100 chars | Prénom |
| Nom | input text | ✅ | max 100 chars | Nom de famille |
| Email | input email | ✅ | format email, unique | Identifiant connexion |
| Téléphone portable | input tel | ❌ | format tel | Pour double auth |
| Mot de passe | input password | ✅ (création) | Règles complexité | Mot de passe |

**Règles de complexité mot de passe :**
- ✅ 8 caractères minimum
- ✅ 1 minuscule
- ✅ 1 majuscule
- ✅ 1 chiffre ou caractère spécial
- Indicateur visuel : barre de niveau de sécurité

#### Section 2 : Paramétrage accès
| Champ | Type | Description |
|-------|------|-------------|
| (Section vide ou paramètres avancés) | - | Configurable |

#### Section 3 : Associer l'accès aux agendas
| Champ | Type | Description |
|-------|------|-------------|
| Liste des agendas | multi-select checkbox | Agendas gérables par cet utilisateur |

#### Section 4 : Attribuer les permissions
| Champ | Type | Options | Description |
|-------|------|---------|-------------|
| Permissions | multi-select dropdown | "Tous", "Administrateur", ... | Rôles système |

### Rôles et Permissions
| Rôle | Droits |
|------|--------|
| Administrateur | Accès complet, gestion utilisateurs, paramètres |
| Staff | Gestion RDV, clients, accès limité paramètres |
| Lecture seule | Consultation uniquement |

---

## 7.4 Page NOTIFICATIONS

### Onglets disponibles
- **POUR VOS CLIENTS** : Notifications envoyées aux clients
- **POUR VOTRE ÉQUIPE** : Notifications internes
- **PRÉFÉRENCES** : Paramètres généraux

### Section E-mails de notification (Clients)
| Paramètre | Type | Options | Description |
|-----------|------|---------|-------------|
| À la création/annulation/modification RDV | toggle | Activé/Désactivé | Email automatique |
| Pour rappeler les RDV | toggle + input | Activé + [X] heure(s) avant | Rappel avant RDV |
| Pour les RDV non honorés | toggle | Activé/Désactivé | Email si absent |
| Pour les RDV terminés | toggle | Activé/Désactivé | Email post-RDV |

### Section SMS de notification (Clients)
| Paramètre | Type | Options | Description |
|-----------|------|---------|-------------|
| Pour confirmer le RDV | toggle | Activé/Désactivé | SMS confirmation |
| En cas d'annulation de RDV | toggle | Activé/Désactivé | SMS annulation |
| Pour les RDV non honorés | toggle | Activé/Désactivé | SMS si absent |
| Pour les RDV terminés | toggle | Activé/Désactivé | SMS post-RDV |
| Pour rappeler le RDV | toggle + input | Activé + [X] heure(s) avant | Rappel SMS |
| Rappel SMS étendu | toggle | Activé/Désactivé | SMS long (2 crédits) |

---

## 7.5 Page DONNÉES

### Onglets disponibles
- **IMPORTER** : Import de données
- **EXPORTER** : Export de données
- **NETTOYER** : Suppression données

### Import
| Type | Format | Description |
|------|--------|-------------|
| Fichier client | CSV | Import clients en masse |
| Rendez-vous | CSV | Import RDV en masse |

### Export
| Type | Format | Description |
|------|--------|-------------|
| Fichier client | CSV/Excel | Export liste clients |
| Rendez-vous | CSV/Excel | Export historique RDV |
| Statistiques | PDF | Rapports |

---

## 7.6 Page PRISE DE RENDEZ-VOUS (Configuration publique)

### Paramètres de la page publique
| Paramètre | Type | Description |
|-----------|------|-------------|
| Prise de RDV en ligne | toggle | Activer/Désactiver booking |
| URL ClicRDV | readonly | Lien public unique |
| Configurer l'affichage | button | Personnalisation visuelle |

---

## 7.7 Page STATISTIQUES

### Métriques disponibles
| Métrique | Description |
|----------|-------------|
| Nombre de RDV | Total par période |
| Taux de venue | % de RDV honorés |
| Taux d'annulation | % de RDV annulés |
| Nouveaux clients | Acquisitions |
| RDV par agenda | Répartition employés |
| RDV par prestation | Répartition services |
| CA généré | Chiffre d'affaires |

---

# 8. LOGIQUE DE LA GRILLE DE PLANNING

## 8.1 Gestion des Chevauchements

### Comportement actuel observé
Quand deux ou plusieurs RDV sont programmés à la même heure sur le même employé :
```
┌─────────────────────────────────────┐
│         Colonne Employé             │
├─────────────────────────────────────┤
│ 8h  │ [RDV1] [RDV2] [RDV3]         │  ← Affichage CÔTE À CÔTE
│     │ ┌────┐ ┌────┐ ┌────┐         │
│     │ │ A  │ │ B  │ │ C  │         │
│     │ └────┘ └────┘ └────┘         │
├─────────────────────────────────────┤
│ 9h  │ [RDV4]                       │  ← Un seul RDV = pleine largeur
│     │ ┌──────────────────┐         │
│     │ │       D          │         │
│     │ └──────────────────┘         │
└─────────────────────────────────────┘
```

### Règles d'affichage
1. **Sans chevauchement** : Le RDV occupe 100% de la largeur de la colonne
2. **Avec chevauchement** : Les RDV se partagent la largeur équitablement (50% chacun pour 2, 33% pour 3, etc.)
3. **Positionnement** : Côte à côte horizontalement
4. **Priorité visuelle** : Premier RDV créé à gauche
5. **Indicateur** : Icône spéciale ou bordure pour signaler le conflit (optionnel)

### Calcul de positionnement
```javascript
function calculateOverlapPositions(appointments, timeSlot) {
  // Filtrer les RDV qui chevauchent ce créneau
  const overlapping = appointments.filter(apt => 
    apt.startTime <= timeSlot.end && apt.endTime >= timeSlot.start
  );
  
  const count = overlapping.length;
  const widthPercent = 100 / count;
  
  return overlapping.map((apt, index) => ({
    ...apt,
    left: `${index * widthPercent}%`,
    width: `${widthPercent}%`
  }));
}
```

### Alerte Surbooking
- Si `Alertes Surbooking` est activé dans les paramètres de l'agenda
- Notification visuelle (icône ⚠️ ou badge)
- Possibilité de notification email/SMS au gestionnaire

## 8.2 Affichage des RDV dans la grille

### Structure d'une carte RDV
```
┌──────────────────────────────────┐
│ [Statut] Heure                   │
│ NOM Client                       │
│ Prestation/Lieu                  │
├──────────────────────────────────┤
│ [Icônes: 📋 📱 ✓]                │
└──────────────────────────────────┘
```

### Codification des statuts visuels
| Statut | Indicateur | Couleur fond carte |
|--------|------------|-------------------|
| A venir | - | Couleur prestation |
| Venu | V | Vert (#55FFAA) |
| Pas Venu | ✗ | Rouge (#FF290B) |
| En attente | ⏳ | Orange (#FF570B) |

### Icônes supplémentaires sur les RDV
| Icône | Signification |
|-------|---------------|
| 📋 | Notes présentes |
| 📱 | Rappel SMS activé |
| ✓ | RDV validé/confirmé |
| 🔄 | RDV récurrent |

## 8.3 Interactions sur la grille

### Actions au clic
| Action | Résultat |
|--------|----------|
| Clic sur cellule vide | Ouvrir modale création RDV |
| Clic sur RDV existant | Ouvrir modale édition RDV |
| Double-clic sur RDV | Ouvrir fiche client détaillée |

### Actions au clic droit
| Option | Action |
|--------|--------|
| Mémoriser ce rendez-vous | Copie en mémoire |
| Supprimer | Suppression avec confirmation |
| --- (séparateur) | --- |
| Copier le rdv mémorisé | Coller le RDV mémorisé |
| Déplacer le rdv mémorisé | Déplacer (copie + suppression original) |

### Drag & Drop (si implémenté)
- Glisser un RDV pour le déplacer dans le temps (même colonne)
- Glisser entre colonnes pour changer d'employé
- Redimensionner par les bords pour modifier la durée

---

# 9. FICHE CLIENT DÉTAILLÉE

## 9.1 Champs de la Fiche Client

### Informations principales
| Champ | Type | Obligatoire | Validation | Description |
|-------|------|-------------|------------|-------------|
| Nom | input text | ✅ | max 100 chars | Nom de famille |
| Prénom | input text | ❌ | max 100 chars | Prénom |
| PMR | select | ❌ | "OUI"/"NON" | Personne à Mobilité Réduite |
| PLANNING | textarea | ❌ | texte libre | Notes planning spécifiques |
| Code | input text | ❌ | max 50 chars | Code client interne |
| Tél. portable | input tel | ❌ | format tel | Mobile |
| Tél. fixe | input tel | ❌ | format tel | Fixe |
| Infos fiche client | textarea | ❌ | texte libre | Notes générales |
| Email | input email | ❌ | format email | Adresse email |

### Statistiques client (lecture seule)
| Métrique | Description |
|----------|-------------|
| Venu à | Pourcentage et ratio (ex: 95% - 339/356 des rdv) |
| Dernier rdv | Date du dernier RDV |
| Prochain rdv | Date/heure du prochain RDV |
| Total dépensé | Montant cumulé |

### Actions disponibles
- Voir les statistiques »
- Voir ses rdv »
- Revenir au rdv »

---

# 10. SCHÉMA SQL COMPLET ACTUALISÉ

## 10.1 Table `organizations` (mise à jour)
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  postal_code VARCHAR(10),
  city VARCHAR(100),
  phone VARCHAR(50),
  email VARCHAR(255),
  public_url VARCHAR(255) UNIQUE,
  
  -- Paramètres de réservation globaux
  online_booking_enabled BOOLEAN DEFAULT true,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 10.2 Table `employees` (mise à jour complète)
```sql
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Informations de base
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(50),
  description TEXT,
  color VARCHAR(7) DEFAULT '#FFFFFF',
  image_url TEXT,
  is_visible_online BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  
  -- Adresse spécifique
  address TEXT,
  postal_code VARCHAR(10),
  city VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  phone VARCHAR(50),
  
  -- Paramètres de réservation
  booking_latest_mode VARCHAR(20) DEFAULT 'last_moment', -- 'last_moment' | 'custom'
  booking_latest_value INTEGER, -- en minutes si custom
  booking_earliest_value INTEGER DEFAULT 3,
  booking_earliest_unit VARCHAR(10) DEFAULT 'months', -- 'days' | 'weeks' | 'months'
  booking_interval_mode VARCHAR(20) DEFAULT 'no_delay', -- 'no_delay' | 'custom'
  booking_interval_value INTEGER, -- en minutes si custom
  booking_modification_mode VARCHAR(20) DEFAULT 'last_moment', -- 'last_moment' | 'custom'
  booking_modification_value INTEGER DEFAULT 2,
  booking_modification_unit VARCHAR(10) DEFAULT 'days',
  booking_slot_interval INTEGER DEFAULT 15, -- en minutes
  booking_slot_alignment VARCHAR(20) DEFAULT 'asap', -- 'asap' | 'hour' | 'hour_plus'
  
  -- Alertes
  alert_overbooking BOOLEAN DEFAULT false,
  alert_new_appointment BOOLEAN DEFAULT false,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_employees_org ON employees(organization_id);
CREATE INDEX idx_employees_active ON employees(organization_id, is_active);
```

## 10.3 Table `services` (mise à jour complète)
```sql
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  category_id UUID REFERENCES service_categories(id) ON DELETE SET NULL,
  
  -- Informations de base
  name VARCHAR(255) NOT NULL,
  abbreviation VARCHAR(10),
  description TEXT,
  color VARCHAR(7) DEFAULT '#4A90D9',
  image_url TEXT,
  client_code VARCHAR(50), -- Id client interne
  
  -- Paramètres
  duration_minutes INTEGER DEFAULT 30,
  price DECIMAL(10,2) DEFAULT 0,
  price_variable BOOLEAN DEFAULT false,
  is_visible_online BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_services_org ON services(organization_id);
CREATE INDEX idx_services_category ON services(category_id);
```

## 10.4 Table `service_categories`
```sql
CREATE TABLE service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 10.5 Table `employee_categories`
```sql
CREATE TABLE employee_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  color VARCHAR(7),
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 10.6 Table `employee_services` (liaison many-to-many)
```sql
CREATE TABLE employee_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, service_id)
);
```

## 10.7 Table `clients` (mise à jour complète)
```sql
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Informations de base
  last_name VARCHAR(255) NOT NULL,
  first_name VARCHAR(255),
  phone_mobile VARCHAR(50),
  phone_fixed VARCHAR(50),
  email VARCHAR(255),
  
  -- Informations complémentaires
  code VARCHAR(50), -- Code client interne
  is_pmr BOOLEAN DEFAULT false, -- Personne à Mobilité Réduite
  planning_notes TEXT, -- Notes spécifiques planning
  general_notes TEXT, -- Infos fiche client
  
  -- Champs personnalisés (JSON pour flexibilité)
  custom_fields JSONB DEFAULT '{}',
  
  -- Statistiques (dénormalisées pour performance)
  total_appointments INTEGER DEFAULT 0,
  attended_appointments INTEGER DEFAULT 0,
  total_spent DECIMAL(10,2) DEFAULT 0,
  last_appointment_at TIMESTAMPTZ,
  next_appointment_at TIMESTAMPTZ,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_clients_org ON clients(organization_id);
CREATE INDEX idx_clients_name ON clients(organization_id, last_name);
CREATE INDEX idx_clients_email ON clients(organization_id, email);
CREATE INDEX idx_clients_phone ON clients(organization_id, phone_mobile);
```

## 10.8 Table `appointments` (mise à jour complète)
```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  service_id UUID REFERENCES services(id) ON DELETE SET NULL,
  
  -- Horaires
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  
  -- Statut
  status VARCHAR(20) DEFAULT 'scheduled', 
  -- 'scheduled' | 'completed' | 'no_show' | 'waiting' | 'cancelled'
  
  -- Informations complémentaires
  notes TEXT, -- Infos RDV
  price DECIMAL(10,2), -- Prix facturé (peut différer du prix service)
  
  -- Notifications
  sms_reminder_enabled BOOLEAN DEFAULT false,
  sms_reminder_sent BOOLEAN DEFAULT false,
  sms_reminder_at TIMESTAMPTZ,
  email_reminder_sent BOOLEAN DEFAULT false,
  email_confirmation_sent BOOLEAN DEFAULT false,
  
  -- Source et traçabilité
  source VARCHAR(20) DEFAULT 'internal', -- 'internal' | 'online' | 'import'
  created_by UUID REFERENCES users(id),
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appointments_employee_date ON appointments(employee_id, start_datetime);
CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_org_date ON appointments(organization_id, start_datetime);
CREATE INDEX idx_appointments_status ON appointments(organization_id, status);
```

## 10.9 Table `users` (mise à jour complète)
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Informations de base
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone_mobile VARCHAR(50),
  
  -- Rôle et permissions
  role VARCHAR(50) DEFAULT 'staff', -- 'admin' | 'staff' | 'readonly'
  permissions JSONB DEFAULT '[]', -- Liste des permissions spécifiques
  
  -- Liaison optionnelle avec un agenda
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  
  -- État du compte
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMPTZ,
  password_reset_token VARCHAR(255),
  password_reset_expires TIMESTAMPTZ,
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
```

## 10.10 Table `user_employees` (accès aux agendas)
```sql
CREATE TABLE user_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, employee_id)
);
```

## 10.11 Table `permissions` (définition des droits)
```sql
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL, -- 'admin', 'manage_appointments', etc.
  name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 10.12 Table `notification_settings`
```sql
CREATE TABLE notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Notifications EMAIL clients
  email_on_create_modify_cancel BOOLEAN DEFAULT false,
  email_reminder_enabled BOOLEAN DEFAULT false,
  email_reminder_hours INTEGER DEFAULT 24,
  email_on_no_show BOOLEAN DEFAULT false,
  email_on_completed BOOLEAN DEFAULT false,
  
  -- Notifications SMS clients
  sms_on_confirm BOOLEAN DEFAULT false,
  sms_on_cancel BOOLEAN DEFAULT false,
  sms_on_no_show BOOLEAN DEFAULT false,
  sms_on_completed BOOLEAN DEFAULT false,
  sms_reminder_enabled BOOLEAN DEFAULT false,
  sms_reminder_hours INTEGER DEFAULT 24,
  sms_extended_reminder BOOLEAN DEFAULT false, -- Facturé 2 SMS
  
  -- Templates personnalisés (JSON)
  email_templates JSONB DEFAULT '{}',
  sms_templates JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 10.13 Table `absences` (congés/indisponibilités)
```sql
CREATE TABLE absences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  
  -- Type d'événement
  event_type VARCHAR(20) DEFAULT 'absence', -- 'absence' | 'opening' | 'note'
  
  -- Horaires
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ NOT NULL,
  is_all_day BOOLEAN DEFAULT false,
  
  -- Informations
  reason VARCHAR(255),
  color VARCHAR(7) DEFAULT '#FF290B',
  
  -- Récurrence (format iCal RRULE)
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule TEXT,
  recurrence_end_date DATE,
  recurrence_count INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_absences_employee_date ON absences(employee_id, start_datetime);
```

## 10.14 Table `schedules` (horaires d'ouverture)
```sql
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  
  day_of_week INTEGER NOT NULL, -- 0=Dimanche, 1=Lundi, ...
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  
  is_active BOOLEAN DEFAULT true,
  valid_from DATE,
  valid_until DATE,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_schedules_employee ON schedules(employee_id);
```

## 10.15 Table `appointment_history` (historique modifications)
```sql
CREATE TABLE appointment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
  
  action VARCHAR(20) NOT NULL, -- 'created' | 'modified' | 'cancelled' | 'status_changed'
  changed_by UUID REFERENCES users(id),
  changes JSONB, -- Détail des modifications
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_appointment_history_apt ON appointment_history(appointment_id);
```

---

# 11. INSTRUCTIONS CURSOR COMPLÉMENTAIRES

## 11.1 Composants React à créer

### Formulaires
```
/components/forms/
  AgendaForm.tsx           → Création/édition agenda
  ServiceForm.tsx          → Création/édition prestation
  UserForm.tsx             → Création/édition accès
  ClientForm.tsx           → Création/édition client
  AppointmentForm.tsx      → Création/édition RDV
  AbsenceForm.tsx          → Création/édition absence
  NotificationSettings.tsx → Paramètres notifications
```

### Listes
```
/components/lists/
  AgendaList.tsx           → Liste des agendas
  ServiceList.tsx          → Liste des prestations
  UserList.tsx             → Liste des accès
  ClientList.tsx           → Liste des clients
  AppointmentList.tsx      → Vue liste des RDV
```

### Planning
```
/components/calendar/
  CalendarGrid.tsx         → Grille principale
  TimeColumn.tsx           → Colonne des heures
  EmployeeColumn.tsx       → Colonne par employé
  AppointmentCard.tsx      → Carte RDV
  OverlapHandler.tsx       → Gestion chevauchements
  ContextMenu.tsx          → Menu clic droit
  DragDropLayer.tsx        → Couche drag & drop
```

## 11.2 Hooks personnalisés
```typescript
// hooks/useAppointmentMemory.ts
export function useAppointmentMemory() {
  const [memorizedAppointment, setMemorizedAppointment] = useState(null);
  
  const memorize = (appointment) => setMemorizedAppointment(appointment);
  const clear = () => setMemorizedAppointment(null);
  const copy = (targetEmployeeId, targetDateTime) => { /* ... */ };
  const move = (targetEmployeeId, targetDateTime) => { /* ... */ };
  
  return { memorizedAppointment, memorize, clear, copy, move };
}

// hooks/useOverlapCalculation.ts
export function useOverlapCalculation(appointments, date) {
  // Retourne les positions calculées pour chaque RDV
}
```

## 11.3 Validation Zod
```typescript
// schemas/agenda.ts
export const agendaSchema = z.object({
  name: z.string().min(1).max(255),
  is_visible_online: z.boolean().default(false),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  description: z.string().max(500).optional(),
  // ... autres champs
});

// schemas/service.ts
export const serviceSchema = z.object({
  name: z.string().min(1).max(255),
  duration_minutes: z.number().min(5).max(480),
  price: z.number().min(0).optional(),
  // ... autres champs
});

// schemas/user.ts
export const userSchema = z.object({
  email: z.string().email(),
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  password: z.string()
    .min(8)
    .regex(/[a-z]/, "Doit contenir une minuscule")
    .regex(/[A-Z]/, "Doit contenir une majuscule")
    .regex(/[0-9!@#$%^&*]/, "Doit contenir un chiffre ou caractère spécial"),
  // ... autres champs
});
```

---

*Fin du complément STRUCTURE_APPLICATION.md*