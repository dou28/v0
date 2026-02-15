// ============================================
// TYPES POUR LE MODULE PLANNING & DISPATCH 2.0
// ============================================

/**
 * Récurrence de planning
 */
export interface PlanningRecurrence {
  id: string;
  title: string;
  organization_id?: string;
  client_id?: string;
  client_name?: string;
  pickup_address?: string;
  dropoff_address?: string;
  scheduled_time?: string; // Format TIME (HH:MM:SS)
  recurrence_pattern?: string; // Ex: "Lundi, Mercredi, Vendredi"
  color?: string; // Couleur hexadécimale
  category?: string; // Catégorie/Vivier (Taxi, DAME, Autres, Vérif, Scolaire, etc.)
  type?: string; // Alias pour category (compatibilité)
  notes?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
}

/**
 * Course planifiée
 */
export interface PlanningCourse {
  id: string;
  organization_id?: string;
  recurrence_id?: string;
  driver_id?: string;
  client_id?: string;
  vehicle_id?: string;
  scheduled_date: string; // Format DATE (YYYY-MM-DD)
  scheduled_time?: string; // Format TIME (HH:MM:SS)
  pickup_address?: string;
  dropoff_address?: string;
  status: "planned" | "completed" | "no_show" | "cancelled";
  notes?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  // Relations (chargées via select)
  recurrence?: PlanningRecurrence;
  client?: Client;
  driver?: Driver;
  vehicle?: Vehicle;
}

/**
 * Log d'utilisation de véhicule
 */
export interface VehicleUsageLog {
  id: string;
  organization_id?: string;
  vehicle_id: string;
  driver_id?: string;
  km_before: number;
  km_after: number;
  usage_date: string; // Format DATE (YYYY-MM-DD)
  notes?: string;
  created_at?: string;
  created_by?: string;
}

/**
 * Chauffeur (pour le planning)
 */
export interface Driver {
  id: string;
  email?: string;
  nom?: string;
  prenom?: string;
  color?: string; // Couleur assignée au chauffeur
  vehicule?: string; // Immatriculation du véhicule assigné
}

/**
 * Vivier/Catégorie (pour le planning)
 */
export interface Vivier {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  category?: string; // Ex: "taxi", "dame", "scolaire"
}

/**
 * Colonne unifiée (Chauffeur ou Vivier)
 */
export interface PlanningColumn {
  id: string;
  type: "driver" | "vivier";
  name: string;
  color: string; // Couleur pastel pour le fond
  icon?: string;
  // Pour les chauffeurs uniquement
  email?: string;
  nom?: string;
  prenom?: string;
  vehicule?: string;
  // Pour les viviers uniquement
  category?: string;
}

/**
 * Client (simplifié pour le planning)
 */
export interface Client {
  id: string;
  name?: string; // Pour compatibilité
  nom?: string;
  prenom?: string;
  raison_sociale?: string;
  phone?: string; // Pour compatibilité
  tel?: string;
  email?: string;
  address?: string; // Pour compatibilité
  adresse?: string;
  code_postal?: string;
  ville?: string;
  organization_id?: string;
  notes?: string;
}

/**
 * Véhicule (simplifié pour le planning)
 */
export interface Vehicle {
  id: string;
  immatriculation: string;
  marque?: string;
  modele?: string;
  kmActuel?: number;
  organization_id?: string;
}

/**
 * Note (pour les clients)
 */
export interface Note {
  id: string;
  title?: string;
  description?: string;
  created_at?: string;
  organization_id?: string;
  vehicleId?: string;
}

/**
 * Props pour PlanningDispatch
 */
export interface PlanningDispatchProps {
  organizationId: string | null;
  userRole?: string;
  userId?: string;
}

/**
 * Props pour RecurrencesList
 */
export interface RecurrencesListProps {
  recurrences: PlanningRecurrence[];
  onSelect: (recurrence: PlanningRecurrence) => void;
  selectedId?: string;
  onMarkStatus?: (recurrenceId: string, status: "completed" | "no_show") => void;
  onAddVivier?: () => void;
  organizationId?: string | null;
}

/**
 * Props pour PlanningCalendar
 */
export interface PlanningCalendarProps {
  drivers: Driver[];
  recurrences: PlanningRecurrence[];
  isDriver: boolean;
  currentDriverId?: string | null;
  onDropRecurrence: (recurrenceId: string, driverId: string, date: Date) => void;
  onCourseClick: (course: PlanningCourse) => void;
  onCourseContextMenu: (e: React.MouseEvent, course: PlanningCourse) => void;
  onKmButtonClick?: (driverId: string) => void;
  onAddDriverClick?: () => void;
  organizationId?: string | null;
  loading?: boolean;
  refreshTrigger?: number;
  viewMode?: "columns" | "list";
  dateView?: "today" | "week" | "month";
  currentDate?: Date;
  pendingEvents?: Array<{
    type: 'create' | 'update' | 'delete';
    eventId?: string;
    courseData?: any;
    originalData?: any;
  }>;
  timeStart?: number;
  timeEnd?: number;
  timeStep?: number;
  columnWidth?: number;
}

/**
 * Props pour RecurrencesList
 */
export interface RecurrencesListProps {
  recurrences: PlanningRecurrence[];
  onSelect: (recurrence: PlanningRecurrence) => void;
  selectedId?: string;
  onMarkStatus?: (recurrenceId: string, status: "completed" | "no_show") => void;
  onAddVivier?: () => void;
  onAddRecurrenceToVivier?: (vivierId: string) => void;
  organizationId?: string | null;
}

/**
 * Props pour VehicleUsageForm
 */
export interface VehicleUsageFormProps {
  open: boolean;
  onClose: () => void;
  organizationId?: string;
  driverId?: string | null;
}

/**
 * Props pour ClientDetailsDrawer
 */
export interface ClientDetailsDrawerProps {
  open: boolean;
  onClose: () => void;
  course: PlanningCourse | null;
  organizationId?: string;
}

/**
 * Menu contextuel
 */
export interface ContextMenuState {
  x: number;
  y: number;
  course: PlanningCourse;
}
