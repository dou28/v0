import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Car,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Upload,
  X,
  MapPin,
  User,
  Calendar,
  Gauge,
  Wrench,
  Image as ImageIcon,
  Euro,
  History,
  TrendingUp,
  FileText,
  Download,
  CheckCircle2,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Hash,
  FileScan,
  Loader2,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card3D } from "./Card3D";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { toast } from "sonner";
import { useData } from "../contexts/DataContext";
import { CustomFieldsEditor, CustomField } from "./CustomFieldsEditor";
import { supabase } from "../utils/supabase/client";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { formatDateFr, formatKilometrage, formatMontant, formatNomFamille, formatTitleCase } from "@/utils/formatters";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Check, ChevronsUpDown, Plus as PlusIcon } from "lucide-react";
import { supabase as supabaseClient } from "../utils/supabase/client";
import { InspectionPhotoUpload } from "./inspection/InspectionPhotoUpload";
import { InspectionPhotoGallery } from "./inspection/InspectionPhotoGallery";
import { getRevisionAlertLevel } from "@/utils/maintenanceAlerts";
import { StatusBadge } from "./StatusBadge";
import { VehicleMaintenanceHistory } from "./VehicleMaintenanceHistory";
import { scanInvoice, type ScanInvoiceResult } from "@/services/scanInvoiceService";

/** Fallback : enregistre une facture dans Supabase Storage si Drive échoue. Retourne l’URL signée ou null. */
async function uploadFactureToSupabaseStorage(
  fileDataUrl: string,
  mimeType: string,
  fileName: string,
  orgId: string,
  interventionId: string,
  userId: string | undefined
): Promise<{ fileId: string; webViewLink: string } | null> {
  try {
    const base64 = fileDataUrl.includes(",") ? fileDataUrl.split(",")[1]?.trim() : fileDataUrl;
    if (!base64) return null;
    const bin = atob(base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const blob = new Blob([arr], { type: mimeType });
    const storagePath = `factures/${orgId}/${interventionId}/${fileName}`;
    const { error: uploadErr } = await supabaseClient.storage.from("documents").upload(storagePath, blob, { upsert: true });
    if (uploadErr) return null;
    const { data: urlData } = await supabaseClient.storage.from("documents").createSignedUrl(storagePath, 60 * 60 * 24 * 365);
    if (!urlData?.signedUrl) return null;
    if (orgId && orgId !== "default" && userId) {
      await supabaseClient.from("documents").insert({
        name: fileName,
        category: "Interventions",
        type: mimeType,
        size: "0",
        file_key: storagePath,
        signed_url: urlData.signedUrl,
        organization_id: orgId,
        uploaded_by: userId,
        entity_type: "intervention",
        entity_id: interventionId,
      }).catch(() => {});
    }
    return { fileId: storagePath, webViewLink: urlData.signedUrl };
  } catch {
    return null;
  }
}

interface Facture {
  id: string;
  nom: string;
  fichier: string; // Base64 ou URL
  type: string; // "image" | "pdf" | "autre"
}

interface Intervention {
  id: string;
  date: string;
  lieu: string;
  type: string;
  description: string;
  remarques?: string; // Ce qui a été remarqué
  cout: number;
  kilometrage?: number; // Kilométrage au moment de l'intervention
  vehiculeId: string;
  factures: Facture[]; // Factures associées à cette intervention
}

interface Vehicle {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  finition?: string; // Finition du véhicule (ex: GTI, Sport, Executive)
  couleur?: string; // Couleur du véhicule
  type: string;
  statut: "En service" | "Maintenance" | "Disponible" | "Hors service";
  chauffeur?: string;
  km: string;
  kmActuel: number; // Kilométrage actuel en nombre
  date_releve_km?: string; // Date de relevé du kilométrage
  vin?: string; // Numéro VIN (17 caractères)
  annee_mise_circulation: string; // Année de première mise en circulation
  nombre_places: number; // Nombre de places dans le véhicule (5, 7, 9, etc.)
  // Kilométrages des dernières interventions
  derniere_revision_km: number; // Kilométrage de la dernière révision
  derniere_vidange_km?: number; // Kilométrage de la dernière vidange
  derniere_distribution_km: number; // Kilométrage de la dernière distribution
  derniere_courroie_km: number; // Kilométrage de la dernière courroie accessoire
  // Intervalles configurables en km
  intervalle_revision_km: number; // Intervalle pour les révisions (ex: 15000 km)
  intervalle_distribution_km: number; // Intervalle pour la distribution (ex: 100000 km)
  intervalle_courroie_km: number; // Intervalle pour la courroie (ex: 60000 km)
  intervalle_vidange_km: number; // Intervalle pour la vidange (ex: 15000 km)
  prochaine_vidange_km: number;
  // Dates spécifiques
  controle_technique: string; // Date du prochain contrôle technique
  photo?: string;
  isTaxi: boolean; // Est-ce un taxi ?
  date_vp?: string; // Date de la visite périodique (pour taxis)
  isTpmr: boolean; // Véhicule équipé TPMR
  attelage: boolean; // Véhicule avec attelage
  // Pneus
  frontTireSize?: string; // Dimension pneus avant
  rearTireSize?: string; // Dimension pneus arrière
  // Huile moteur
  engineOilType?: string; // Type d'huile moteur
  engineOilCapacity?: string; // Capacité d'huile moteur
  // Liquide de refroidissement
  coolantType?: string; // Type de liquide de refroidissement
  history_sheet_url?: string; // URL du Google Sheet pour l'historique des interventions
  // Crédit
  hasCredit?: boolean;
  creditType?: "Crédit Classique" | "Crédit-bail";
  creditAmount?: number;
  creditAmountHT?: number; // Montant hors taxes (€)
  creditTVA?: number; // TVA récupérable (€) – Crédit-bail uniquement
  creditMonthlyPayment?: number;
  creditStartDate?: string;
  creditEndDate?: string;
  creditBank?: string;
  custom_fields?: Array<{ id: string; label: string; value: string }>;
}

// Données par défaut vides - Les données sont chargées depuis Supabase
const DEFAULT_VEHICLES: Vehicle[] = [];
const DEFAULT_INTERVENTIONS: Intervention[] = [];

interface VehiclesManagerProps {
  userRole?: string;
}

// Fonction pour formater l'immatriculation (majuscules + tirets automatiques)
const formatImmatriculation = (value: string): string => {
  // Enlever tous les caractères non alphanumériques et convertir en majuscules
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Format français standard: AA-123-AA ou AA-123-BB
  // On prend les lettres et chiffres et on ajoute les tirets
  if (cleaned.length <= 2) {
    return cleaned;
  } else if (cleaned.length <= 5) {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
  } else {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 5)}-${cleaned.slice(5, 7)}`;
  }
};

// Fonction pour formater en MAJUSCULES (marque)
const formatUpperCase = (value: string): string => {
  return value.toUpperCase();
};

// Fonction pour formater avec première lettre de chaque mot en majuscule (modèle, finition, couleur, type huile, noms)
const formatCapitalize = (value: string): string => {
  if (!value) return value;
  return value
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

// Fonction pour formater les téléphones avec espaces tous les 2 chiffres
const formatPhone = (value: string): string => {
  // Enlever tous les caractères non numériques
  const cleaned = value.replace(/\D/g, '');
  // Ajouter un espace tous les 2 chiffres
  return cleaned.match(/.{1,2}/g)?.join(' ') || cleaned;
};

// Fonction pour formater les dimensions de pneus à la saisie (255/55 R16)
const formatTireDimension = (value: string): string => {
  if (!value) return value;

  // Convertir en majuscules
  const upper = value.toUpperCase();

  // Enlever tous les caractères sauf chiffres, lettres et espaces
  const cleaned = upper.replace(/[^0-9A-Z\s]/g, '');

  // Séparer les chiffres et la partie avec R
  const match = cleaned.match(/^(\d{0,3})(\d*)(.*)$/);

  if (!match) return upper;

  const [, first, second, rest] = match;

  // Si on a les 3 premiers chiffres et d'autres chiffres, ajouter le /
  if (first.length === 3 && second.length > 0) {
    return `${first}/${second}${rest ? ' ' + rest.trim() : ''}`;
  }

  return cleaned;
};

/** Formate une référence pneu pour l'affichage (espaces pour lisibilité). Ex: 215/60R17C109107T8PR → 215/60 R17 C 109/107 T 8PR */
const formatTireDisplay = (value: string): string => {
  if (!value || typeof value !== 'string') return value;
  const s = value.trim();
  if (!s) return value;
  // Espace avant R (diamètre) : 215/60R17 → 215/60 R17
  let out = s.replace(/(\d)\s*([R])\s*(\d)/gi, '$1 $2$3');
  // Espace avant C (renforcé) : R17C → R17 C
  out = out.replace(/([R]\d+)\s*([C])/gi, '$1 $2 ');
  // Après C : 109107 ou 109/107 ; si 6 chiffres consécutifs → 109/107
  out = out.replace(/([C]\s*)(\d{3})(\d{3})(?=[T]|$)/gi, '$1$2/$3 ');
  // Espace avant T (indice de vitesse) : 107T → 107 T
  out = out.replace(/(\d)\s*([T])(?=[A-Z]|\d|$)/gi, '$1 $2 ');
  return out.replace(/\s+/g, ' ').trim();
};

// Fonction pour formater la capacité d'huile moteur (ajoute " L" à la fin)
const formatOilCapacity = (value: string): string => {
  if (!value) return value;

  // Enlever tout sauf les chiffres et le point décimal
  const cleaned = value.replace(/[^\d.]/g, '');

  // Si on a un nombre, ajouter " L"
  if (cleaned) {
    return `${cleaned} L`;
  }

  return value;
};

export function VehiclesManager({ userRole }: VehiclesManagerProps = {}) {
  // Utiliser le contexte pour les véhicules et interventions
  const {
    vehicles,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    interventions,
    addIntervention,
    updateIntervention,
    deleteIntervention,
    refreshInterventions,
    refreshData,
    drivers,
    getVehicleAssignmentHistory,
    organizationId: organizationIdFromContext,
  } = useData();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showEditVehicle, setShowEditVehicle] = useState(false);
  const [showAddIntervention, setShowAddIntervention] = useState(false);
  const [showEditIntervention, setShowEditIntervention] = useState(false);
  const [editingIntervention, setEditingIntervention] = useState<Intervention | null>(null);
  const [showAssignmentHistory, setShowAssignmentHistory] = useState(false);
  const [assignmentHistorySearch, setAssignmentHistorySearch] = useState("");
  const [inspectionPhotosVersion, setInspectionPhotosVersion] = useState(0);
  const [showMaintenanceHistory, setShowMaintenanceHistory] = useState(false);
  const [openingSheetLoading, setOpeningSheetLoading] = useState(false);
  const [showManualSetupGuide, setShowManualSetupGuide] = useState(false);
  const [manualSetupGuideImmat, setManualSetupGuideImmat] = useState<string | null>(null);
  const [manualSetupGuideFolderUrl, setManualSetupGuideFolderUrl] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
    statut: "Disponible",
  });
  const [editedVehicle, setEditedVehicle] = useState<Partial<Vehicle>>({});
  const [newIntervention, setNewIntervention] = useState<Partial<Intervention>>({ factures: [] });
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
  const [uploadedFactures, setUploadedFactures] = useState<Facture[]>([]); // Factures temporaires pour l'intervention en cours
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  
  // États pour l'autocomplétion des lieux
  const [recurringLocations, setRecurringLocations] = useState<string[]>([]);
  const [locationInputOpen, setLocationInputOpen] = useState(false);
  const [locationSearchQuery, setLocationSearchQuery] = useState("");
  
  // États pour l'autocomplétion des types d'intervention
  const [recurringInterventionTypes, setRecurringInterventionTypes] = useState<string[]>([]);
  const [typeInputOpen, setTypeInputOpen] = useState(false);
  const [typeSearchQuery, setTypeSearchQuery] = useState("");
  
  // États pour les menus déroulants du formulaire MODIFICATION d'intervention
  const [editLocationInputOpen, setEditLocationInputOpen] = useState(false);
  const [editLocationSearchQuery, setEditLocationSearchQuery] = useState("");
  const [editTypeInputOpen, setEditTypeInputOpen] = useState(false);
  const [editTypeSearchQuery, setEditTypeSearchQuery] = useState("");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const vehiclesPerPage = 6; // 2 lignes de 3 véhicules
  const vehiclesContainerRef = useRef<HTMLDivElement>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showScanFactureDialog, setShowScanFactureDialog] = useState(false);
  const [scanFactureResult, setScanFactureResult] = useState<ScanInvoiceResult | null>(null);
  const [scanFactureFile, setScanFactureFile] = useState<File | null>(null);
  const [scanFactureLoading, setScanFactureLoading] = useState(false);
  const [scanFactureCreating, setScanFactureCreating] = useState(false);
  const scanFactureInputRef = useRef<HTMLInputElement>(null);

  const filteredVehicles = vehicles.filter((vehicle) => {
    const searchStr = searchQuery.toLowerCase();
    return (
      vehicle.immatriculation.toLowerCase().includes(searchStr) ||
      vehicle.marque.toLowerCase().includes(searchStr) ||
      vehicle.modele.toLowerCase().includes(searchStr) ||
      vehicle.type.toLowerCase().includes(searchStr) ||
      vehicle.chauffeur?.toLowerCase().includes(searchStr)
    );
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredVehicles.length / vehiclesPerPage);
  const startIndex = (currentPage - 1) * vehiclesPerPage;
  const endIndex = startIndex + vehiclesPerPage;
  const paginatedVehicles = filteredVehicles.slice(startIndex, endIndex);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Charger les lieux récurrents depuis la base de données
  useEffect(() => {
    const loadRecurringLocations = async () => {
      try {
        const storedOrg = localStorage.getItem('selectedOrg');
        if (!storedOrg) return;

        const org = JSON.parse(storedOrg);
        const organizationId = org.id;

        if (!organizationId) return;

        const { data, error } = await supabase
          .from('recurring_locations')
          .select('name')
          .eq('organization_id', organizationId)
          .order('name', { ascending: true });

        if (error) {
          // Erreur gérée silencieusement
          return;
        }

        setRecurringLocations(data?.map(loc => loc.name) || []);
      } catch (error) {
        // Erreur gérée silencieusement
      }
    };

    loadRecurringLocations();
  }, []);

  // Charger les types d'intervention récurrents depuis la base de données
  useEffect(() => {
    const loadRecurringInterventionTypes = async () => {
      try {
        try {
          const storedOrg = localStorage.getItem('selectedOrg');
          if (!storedOrg) return;

          const org = JSON.parse(storedOrg);
          const organizationId = org.id;

          if (!organizationId) return;

          const { data, error } = await supabase
            .from('recurring_intervention_types')
            .select('name')
            .eq('organization_id', organizationId)
            .order('name', { ascending: true });

          if (error) {
            // Si la table n'existe pas encore, c'est OK
            if (error.code !== '42P01') {
              console.error('Erreur chargement types récurrents:', error);
            }
            return;
          }

          setRecurringInterventionTypes(data?.map(type => type.name) || []);
        } catch (error) {
          // Table n'existe pas encore, c'est OK
        }
      } catch (error) {
        // Erreur gérée silencieusement
      }
    };

    loadRecurringInterventionTypes();
  }, []);

  // Sauvegarder un nouveau lieu récurrent
  const saveRecurringLocation = async (locationName: string) => {
    try {
      const storedOrg = localStorage.getItem('selectedOrg');
      if (!storedOrg) return;

      const org = JSON.parse(storedOrg);
      const organizationId = org.id;

      if (!organizationId || !locationName.trim()) return;

      // Vérifier si le lieu existe déjà
      if (recurringLocations.includes(locationName.trim())) {
        return; // Déjà existant
      }

      const { error } = await supabase
        .from('recurring_locations')
        .insert({
          organization_id: organizationId,
          name: locationName.trim(),
        });

      if (error) {
        // Si c'est une erreur de contrainte unique, c'est OK (déjà existant)
        if (error.code !== '23505') {
          // Erreur gérée silencieusement
        }
        return;
      }

      // Ajouter à la liste locale
      setRecurringLocations([...recurringLocations, locationName.trim()].sort());
      toast.success(`Lieu "${locationName.trim()}" enregistré`);
    } catch (error) {
      // Erreur gérée silencieusement
    }
  };

  // Sauvegarder un nouveau type d'intervention récurrent
  const saveRecurringInterventionType = async (typeName: string) => {
    try {
      const storedOrg = localStorage.getItem('selectedOrg');
      if (!storedOrg) return;

      const org = JSON.parse(storedOrg);
      const organizationId = org.id;

      if (!organizationId || !typeName.trim()) return;

      const typeUpper = typeName.trim().toUpperCase();

      // Vérifier si le type existe déjà
      if (recurringInterventionTypes.some(t => t.toUpperCase() === typeUpper)) {
        return; // Déjà existant
      }

      const { error } = await supabase
        .from('recurring_intervention_types')
        .insert({
          organization_id: organizationId,
          name: typeUpper,
        });

      if (error) {
        // Si c'est une erreur de contrainte unique, c'est OK (déjà existant)
        if (error.code !== '23505') {
          // Erreur gérée silencieusement
        }
        return;
      }

      // Ajouter à la liste locale
      setRecurringInterventionTypes([...recurringInterventionTypes, typeUpper].sort());
      toast.success(`Type "${typeUpper}" enregistré`);
    } catch (error) {
      // Erreur gérée silencieusement
    }
  };


  // Scroll to top when page changes
  useEffect(() => {
    // Force scroll to top when page changes - multiple methods for Electron compatibility
    const scrollToTop = () => {
      // Method 1: Direct ID access (most reliable)
      const mainScrollContainer = document.getElementById('main-scroll-container') as HTMLElement;
      if (mainScrollContainer) {
        // Force immediate scroll (no smooth for reliability in Electron)
        mainScrollContainer.scrollTop = 0;
        // Then try smooth scroll
        try {
          mainScrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
          // Fallback if smooth scroll not supported
          mainScrollContainer.scrollTop = 0;
        }
      }
      
      // Method 2: Query selector fallback
      const scrollableContainer = document.querySelector('.overflow-y-auto') as HTMLElement;
      if (scrollableContainer && scrollableContainer !== mainScrollContainer) {
        scrollableContainer.scrollTop = 0;
      }
    };
    
    // Immediate scroll + delayed scroll for Electron
    scrollToTop();
    setTimeout(scrollToTop, 50);
    setTimeout(scrollToTop, 150);
  }, [currentPage]);

  /** Interventions du véhicule : par id, ou par plaque, ou par VIN (liaison factures). */
  const getVehicleInterventions = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    const vehiculeId = vehicle.id;
    const immat = (vehicle.immatriculation ?? "").trim();
    const vin = (vehicle.vin ?? "").trim();
    return interventions.filter(
      (int) =>
        int.vehiculeId === vehiculeId ||
        (immat && int.vehicle_immatriculation === immat) ||
        (vin && int.vehicle_vin === vin)
    );
  };

  /** Kilométrage le plus élevé parmi les interventions du véhicule (pour mise à jour auto du véhicule). */
  const getMaxKilometrageFromInterventions = (vehicle: { id: string; immatriculation?: string; vin?: string }): number => {
    const ints = getVehicleInterventions(vehicle);
    let max = 0;
    for (const i of ints) {
      const km = i.kilometrage != null ? Number(i.kilometrage) : 0;
      if (km > max) max = km;
    }
    return max;
  };

  /** Intervention avec le kilométrage le plus élevé pour ce véhicule + clé du champ "dernière X (km)" selon le type. */
  const getInterventionWithMaxKm = (vehicle: { id: string; immatriculation?: string; vin?: string }): { km: number; typeLabel: string; field: keyof Vehicle } | null => {
    const ints = getVehicleInterventions(vehicle);
    let best: { km: number; type: string } | null = null;
    for (const i of ints) {
      const km = i.kilometrage != null ? Number(i.kilometrage) : 0;
      if (km <= 0) continue;
      if (!best || km > best.km) best = { km, type: (i.type ?? "").trim() };
    }
    if (!best) return null;
    const typeLower = best.type.toLowerCase();
    let field: keyof Vehicle = "derniere_revision_km";
    let typeLabel = "révision";
    if (/\bvidange\b/.test(typeLower)) {
      field = "derniere_vidange_km";
      typeLabel = "vidange";
    } else if (/\b(revision|révision)\b/.test(typeLower)) {
      field = "derniere_revision_km";
      typeLabel = "révision";
    } else if (/\bdistribution\b/.test(typeLower)) {
      field = "derniere_distribution_km";
      typeLabel = "distribution";
    } else if (/\bcourroie\b/.test(typeLower)) {
      field = "derniere_courroie_km";
      typeLabel = "courroie";
    }
    return { km: best.km, typeLabel, field };
  };

  // Mise à jour automatique : km actuel + une seule "dernière X (km)" selon l'intervention au km le plus élevé
  useEffect(() => {
    if (!selectedVehicle?.id || !refreshData) return;
    const best = getInterventionWithMaxKm(selectedVehicle);
    if (!best || best.km <= 0) return;

    const currentKm = Number(selectedVehicle.kmActuel ?? selectedVehicle.km ?? 0) || 0;
    const currentDerniere = Number(selectedVehicle[best.field] ?? 0) || 0;
    if (best.km <= currentKm && best.km <= currentDerniere) return;

    const vehicleUpdates: Record<string, number> = {};
    if (best.km > currentKm) vehicleUpdates.km_actuel = best.km;
    if (best.km > currentDerniere) vehicleUpdates[best.field] = best.km;

    if (Object.keys(vehicleUpdates).length === 0) return;

    updateVehicle(selectedVehicle.id, vehicleUpdates)
      .then(() => {
        const merged = { ...vehicleUpdates } as Record<string, number>;
        if (vehicleUpdates.km_actuel != null) merged.kmActuel = vehicleUpdates.km_actuel;
        setSelectedVehicle((prev) => (prev ? { ...prev, ...merged } : null));
        return refreshData();
      })
      .then(() => {
        const parts: string[] = [];
        if (vehicleUpdates.km_actuel) parts.push(`km actuel ${vehicleUpdates.km_actuel.toLocaleString("fr-FR")}`);
        if (vehicleUpdates[best.field]) parts.push(`dernière ${best.typeLabel} ${vehicleUpdates[best.field].toLocaleString("fr-FR")} km`);
        toast.success(`Mis à jour depuis l'historique : ${parts.join(", ")}.`);
      })
      .catch(() => {});
  }, [selectedVehicle?.id, interventions]);

  const getTotalDepenses = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    return getVehicleInterventions(vehicle).reduce((sum, int) => sum + (Number(int.cout) || 0), 0);
  };

  // Trouver le chauffeur assigné au véhicule
  const getAssignedDriver = (vehicleImmatriculation?: string) => {
    if (!vehicleImmatriculation || !drivers) return null;
    return drivers.find(driver => driver.vehicule === vehicleImmatriculation);
  };

  const getDepensesThisMonth = (vehicle: { id: string; immatriculation?: string; vin?: string }) => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const ints = getVehicleInterventions(vehicle);
    return ints
      .filter((int) => {
        const intDate = new Date((int as { date?: string; created_at?: string }).date ?? (int as { created_at?: string }).created_at ?? 0);
        return intDate.getMonth() === currentMonth && intDate.getFullYear() === currentYear;
      })
      .reduce((sum, int) => sum + (Number(int.cout) || 0), 0);
  };

  /** Ouvre le Sheet du véhicule (toujours recréer via Edge Function pour éviter "fichier supprimé") */
  const handleOpenVehicleHistorySheet = async () => {
    if (!selectedVehicle) return;
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Chargement</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f1f5f9;"><p style="color:#64748b;">Création du Sheet en cours…</p></body></html>'
      );
      win.document.close();
    }
    setOpeningSheetLoading(true);
    toast.info("Création du Sheet en cours…", { duration: 2000 });
    try {
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/create-or-update`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            vehicleId: selectedVehicle.id,
            immatriculation: selectedVehicle.immatriculation,
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.sheetUrl) {
          if (win && !win.closed) {
            win.location.href = data.sheetUrl;
          } else {
            window.open(data.sheetUrl, "_blank");
          }
          await updateVehicle(selectedVehicle.id, { history_sheet_url: data.sheetUrl });
          toast.success("Historique ouvert");
        } else {
          if (win && !win.closed) win.close();
          toast.error("Impossible d'ouvrir l'historique : aucune URL reçue");
        }
      } else {
        const err = await res.json().catch(() => ({}));
        if (win && !win.closed) win.close();
        toast.error("Impossible d'ouvrir l'historique : " + (err.error || err.details || res.statusText));
      }
    } catch {
      if (win && !win.closed) win.close();
      toast.error("Erreur lors de l'ouverture de l'historique");
    } finally {
      setOpeningSheetLoading(false);
    }
  };

  /** Ouvre le Sheet Google « Historique » de l'organisation (tous les véhicules, tableau rafraîchi à chaque ouverture) */
  const handleOpenHistorySheet = async () => {
    const storedOrg = localStorage.getItem("selectedOrg");
    const org = storedOrg ? (JSON.parse(storedOrg) as { id?: string; name?: string }) : null;
    const organizationId = org?.id;
    if (!organizationId) {
      toast.error("Sélectionnez une organisation.");
      return;
    }
    const winOrg = window.open("", "_blank");
    if (winOrg) {
      winOrg.document.write(
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Chargement</title></head><body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f1f5f9;"><p style="color:#64748b;">Création du Sheet en cours…</p></body></html>'
      );
      winOrg.document.close();
    }
    setOpeningSheetLoading(true);
    toast.info("Création du Sheet en cours…", { duration: 2000 });
    try {
      const payload = { organizationId };
      const doCreateOrUpdate = () =>
        fetch(
          `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/create-or-update-org`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${publicAnonKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );

      let res = await doCreateOrUpdate();

      if (!res.ok && res.status === 507) {
        toast.info("Quota dépassé : nettoyage du compte de service en cours…");
        try {
          const cleanupRes = await fetch(
            `https://${projectId}.supabase.co/functions/v1/cleanup-google-sheets/clear-service-account`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${publicAnonKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({}),
            }
          );
          const cleanupData = await cleanupRes.json().catch(() => ({}));
          const deleted = (cleanupData as { deleted?: number }).deleted ?? 0;
          const totalFound = (cleanupData as { totalFound?: number }).totalFound ?? 0;
          console.log("[Historique Sheet] Nettoyage compte de service:", {
            status: cleanupRes.status,
            totalFound,
            deleted,
            error: (cleanupData as { error?: string }).error,
          });
          if (cleanupRes.ok && deleted > 0) {
            toast.info(`${deleted} fichier(s) supprimé(s). Nouvelle tentative…`);
          } else if (cleanupRes.ok && totalFound === 0) {
            toast.warning(
              "Le compte de service n'a aucun fichier à supprimer mais le quota Google est dépassé."
            );
          } else if (!cleanupRes.ok) {
            toast.warning("Nettoyage impossible. Réessayez ou videz le Drive manuellement.");
          }
          await new Promise((r) => setTimeout(r, 3000));
          res = await doCreateOrUpdate();
        } catch {
          toast.warning("Nettoyage en erreur. Réessayez ou videz le Drive manuellement.");
        }
      }

      if (res.ok) {
        const data = await res.json();
        if (data.sheetUrl) {
          if (winOrg && !winOrg.closed) winOrg.location.href = data.sheetUrl;
          else window.open(data.sheetUrl, "_blank");
          toast.success("Historique (tous les véhicules) ouvert");
        } else {
          if (winOrg && !winOrg.closed) winOrg.close();
        }
      } else {
        if (winOrg && !winOrg.closed) winOrg.close();
        const err = await res.json().catch(() => ({}));
        const msg = err.error || err.details || res.statusText;
        if (res.status === 507 || (typeof msg === "string" && (msg.includes("quota") || msg.includes("storage")))) {
          toast.warning("Quota Google Drive dépassé. Créez un Sheet « Historique » dans [Org] → Historique interventions.");
        } else {
          toast.error("Impossible d'ouvrir l'historique : " + (msg || res.status));
        }
      }
    } catch {
      if (winOrg && !winOrg.closed) winOrg.close();
      toast.error("Erreur lors de l'ouverture de l'historique");
    } finally {
      setOpeningSheetLoading(false);
    }
  };

  /** OCR : extrait VIN (17 car.) et plaque française du texte reconnu. */
  const extractVinAndPlateFromText = (text: string): { vin: string | null; plate: string | null } => {
    const cleaned = text.replace(/\s+/g, " ");
    // VIN : exactement 17 caractères (norme ISO, pas I/O/Q)
    const vinMatch = cleaned.match(/\b([A-HJ-NPR-Z0-9]{17})\b/);
    const vin = vinMatch ? vinMatch[1].toUpperCase() : null;
    // Plaque FR : AA-123-AA ou AA 123 AA
    const plateMatch = cleaned.match(/\b([A-Z]{2})[\s\-]*(\d{3})[\s\-]*([A-Z]{2})\b/i);
    const plate = plateMatch ? `${plateMatch[1].toUpperCase()}-${plateMatch[2]}-${plateMatch[3].toUpperCase()}` : null;
    return { vin, plate };
  };

  const handleScanVehiclePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner une image (photo de plaque ou de VIN).");
      return;
    }
    setIsScanning(true);
    try {
      const Tesseract = (await import("tesseract.js")).default;
      const { data } = await Tesseract.recognize(file, "fra+eng");
      const { vin, plate } = extractVinAndPlateFromText(data.text);
      setNewVehicle((prev) => ({
        ...prev,
        ...(vin && { vin }),
        ...(plate && { immatriculation: formatImmatriculation(plate) }),
      }));
      if (vin || plate) {
        toast.success(`Scan : ${vin ? `VIN ${vin}` : ""} ${vin && plate ? " · " : ""} ${plate ? `Plaque ${plate}` : ""}`);
      } else {
        toast.info("Aucun VIN ou plaque détecté sur l'image. Vérifiez la netteté et réessayez.");
      }
    } catch (err) {
      toast.error("Erreur lors du scan. Réessayez avec une image plus nette.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanFactureFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choisissez une image (JPEG, PNG).");
      return;
    }
    setScanFactureFile(file);
    setScanFactureResult(null);
    setScanFactureLoading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const result = await scanInvoice(base64, file.type);
      setScanFactureResult(result);
      toast.success("Facture analysée. Vérifiez les données puis validez.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'analyse de la facture.");
      setScanFactureResult(null);
    } finally {
      setScanFactureLoading(false);
    }
  };

  const handleConfirmScanFacture = async () => {
    const orgId = organizationIdFromContext ?? null;
    if (!scanFactureResult || !selectedVehicle || !orgId) return;
    setScanFactureCreating(true);
    try {
      const category = scanFactureResult.prestations?.[0]?.category ?? "entretien";
      const typeMap: Record<string, string> = {
        entretien: "entretien", reparation: "reparation", pneus: "pneus",
        controle_technique: "controle_technique", mecanique: "mecanique",
        freinage: "freinage", liaison_au_sol: "liaison_au_sol",
        electronique: "electronique", carrosserie: "carrosserie", autre: "autre",
      };
      const normalizedType = typeMap[category] ?? "entretien";
      const dateVal = scanFactureResult.date ?? new Date().toISOString().slice(0, 10);
      const km = scanFactureResult.kilometrage ?? null;
      const cout = scanFactureResult.totalTTC ?? scanFactureResult.amountHT ?? 0;
      const interventionPayload = {
        vehiculeId: selectedVehicle.id,
        type: normalizedType,
        description: scanFactureResult.description || "Facture scannée (IA)",
        lieu: scanFactureResult.garageName ?? "",
        date: dateVal,
        kilometrage: km ?? undefined,
        cout: Number(cout),
        factures: [] as Intervention["factures"],
        vehicle_immatriculation: selectedVehicle.immatriculation ?? undefined,
        vehicle_vin: selectedVehicle.vin ?? undefined,
        category,
        garage_name: scanFactureResult.garageName ?? undefined,
        amount_ht: scanFactureResult.amountHT ?? undefined,
        tva_amount: scanFactureResult.tvaAmount ?? undefined,
      };
      const interventionId = await addIntervention(interventionPayload as Omit<Intervention, "id">);
      if (!interventionId) {
        toast.error("Impossible de créer l'intervention.");
        return;
      }
      const currentKm = Number(selectedVehicle.kmActuel ?? selectedVehicle.km ?? 0);
      if (km != null && currentKm < km) {
        await updateVehicle(selectedVehicle.id, { kmActuel: km });
        toast.success("Entretien créé et kilométrage du véhicule mis à jour.");
      } else {
        toast.success("Entretien créé à partir de la facture.");
      }
      if (scanFactureFile && interventionId) {
        const ext = scanFactureFile.type === "image/png" ? "png" : "jpg";
        const fileName = `scan-${dateVal}-${scanFactureResult.garageName ?? "facture"}.${ext}`;
        const path = `factures/${orgId}/${interventionId}/${fileName}`;
        const arr = await scanFactureFile.arrayBuffer();
        const { error: uploadErr } = await supabase.storage.from("documents").upload(path, arr, { upsert: true });
        if (!uploadErr) {
          await updateIntervention(interventionId, {
            facture_document_path: path,
          });
        }
      }
      if (refreshData) await refreshData();
      setShowScanFactureDialog(false);
      setScanFactureResult(null);
      setScanFactureFile(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setScanFactureCreating(false);
    }
  };

  const handleAddVehicle = () => {
    if (newVehicle.immatriculation && newVehicle.marque && newVehicle.modele) {
      const vehicle = {
        immatriculation: newVehicle.immatriculation.toUpperCase(),
        marque: formatTitleCase(newVehicle.marque),
        modele: formatTitleCase(newVehicle.modele),
        finition: formatTitleCase(newVehicle.finition || ""),
        couleur: formatTitleCase(newVehicle.couleur || ""),
        type: formatTitleCase(newVehicle.type || "Utilitaire"),
        statut: newVehicle.statut || "Disponible",
        chauffeur: newVehicle.chauffeur ? formatNomFamille(newVehicle.chauffeur) : undefined,
        km: newVehicle.km || "0 km",
        kmActuel: newVehicle.km ? parseInt(newVehicle.km.replace(/[^0-9]/g, ''), 10) : 0,
        date_releve_km: newVehicle.date_releve_km || "",
        vin: newVehicle.vin && newVehicle.vin.length === 17 ? newVehicle.vin.toUpperCase() : undefined,
        annee_mise_circulation: newVehicle.annee_mise_circulation || "",
        nombre_places: newVehicle.nombre_places || 5,
        derniere_revision_km: newVehicle.derniere_revision_km || 0,
        derniere_distribution_km: newVehicle.derniere_distribution_km || 0,
        derniere_courroie_km: newVehicle.derniere_courroie_km || 0,
        intervalle_revision_km: newVehicle.intervalle_revision_km || 0,
        intervalle_distribution_km: newVehicle.intervalle_distribution_km || 0,
        intervalle_courroie_km: newVehicle.intervalle_courroie_km || 0,
        intervalle_vidange_km: newVehicle.intervalle_vidange_km || 0,
        prochaine_vidange_km: 0,
        controle_technique: newVehicle.controle_technique || "",
        photo: photoPreview || undefined,
        isTaxi: newVehicle.isTaxi || false,
        date_vp: newVehicle.date_vp || "",
        isTpmr: newVehicle.isTpmr || false,
        attelage: newVehicle.attelage || false,
        dimension_pneu_avant: newVehicle.frontTireSize || "",
        dimension_pneu_arriere: newVehicle.rearTireSize || "",
        frontTireSize: newVehicle.frontTireSize || "",
        rearTireSize: newVehicle.rearTireSize || "",
        engineOilType: newVehicle.engineOilType || "",
        engineOilCapacity: newVehicle.engineOilCapacity || "",
        coolantType: newVehicle.coolantType || "",
        custom_fields: customFields.length > 0 ? customFields : undefined,
        // Champs crédit (HT / TVA selon type)
        hasCredit: newVehicle.hasCredit || false,
        creditType: newVehicle.creditType || undefined,
        creditAmountHT: newVehicle.creditAmountHT ?? (newVehicle.creditType === "Crédit Classique" ? newVehicle.creditAmount : undefined) ?? newVehicle.creditAmount,
        creditTVA: newVehicle.creditType === "Crédit-bail" ? (newVehicle.creditTVA ?? 0) : undefined,
        creditAmount: newVehicle.creditType === "Crédit Classique"
          ? (newVehicle.creditAmountHT ?? newVehicle.creditAmount ?? 0)
          : (newVehicle.creditAmount ?? (newVehicle.creditAmountHT ?? 0) + (newVehicle.creditTVA ?? 0)),
        creditMonthlyPayment: newVehicle.creditMonthlyPayment || undefined,
        creditStartDate: newVehicle.creditStartDate || undefined,
        creditEndDate: newVehicle.creditEndDate || undefined,
        creditBank: newVehicle.creditBank || undefined,
      };
      
      addVehicle(vehicle);
      setNewVehicle({ statut: "Disponible" });
      setPhotoPreview(null);
      setCustomFields([]);
      setShowAddVehicle(false);
      // toast handled in context
    }
  };

  const handleEditVehicle = () => {
    if (selectedVehicle && editedVehicle.immatriculation && editedVehicle.marque && editedVehicle.modele) {
      const updatedVehicle: Vehicle = {
        ...selectedVehicle,
        immatriculation: editedVehicle.immatriculation.toUpperCase(),
        marque: formatTitleCase(editedVehicle.marque),
        modele: formatTitleCase(editedVehicle.modele),
        finition: formatTitleCase(editedVehicle.finition || selectedVehicle.finition),
        couleur: formatTitleCase(editedVehicle.couleur || selectedVehicle.couleur),
        type: formatTitleCase(editedVehicle.type || selectedVehicle.type),
        statut: editedVehicle.statut || selectedVehicle.statut,
        chauffeur: editedVehicle.chauffeur ? formatNomFamille(editedVehicle.chauffeur) : selectedVehicle.chauffeur,
        km: editedVehicle.km || selectedVehicle.km,
        kmActuel: editedVehicle.km ? parseInt(editedVehicle.km.replace(/[^0-9]/g, ''), 10) : selectedVehicle.kmActuel,
        date_releve_km: editedVehicle.date_releve_km || selectedVehicle.date_releve_km || "",
        vin: editedVehicle.vin !== undefined ? (editedVehicle.vin?.length === 17 ? editedVehicle.vin.toUpperCase() : undefined) : selectedVehicle.vin,
        annee_mise_circulation: editedVehicle.annee_mise_circulation || selectedVehicle.annee_mise_circulation,
        nombre_places: editedVehicle.nombre_places || selectedVehicle.nombre_places,
        derniere_revision_km: editedVehicle.derniere_revision_km ?? selectedVehicle.derniere_revision_km,
        derniere_distribution_km: editedVehicle.derniere_distribution_km ?? selectedVehicle.derniere_distribution_km,
        derniere_courroie_km: editedVehicle.derniere_courroie_km ?? selectedVehicle.derniere_courroie_km,
        intervalle_revision_km: editedVehicle.intervalle_revision_km ?? selectedVehicle.intervalle_revision_km,
        intervalle_distribution_km: editedVehicle.intervalle_distribution_km ?? selectedVehicle.intervalle_distribution_km,
        intervalle_courroie_km: editedVehicle.intervalle_courroie_km ?? selectedVehicle.intervalle_courroie_km,
        intervalle_vidange_km: editedVehicle.intervalle_vidange_km ?? selectedVehicle.intervalle_vidange_km,
        controle_technique: editedVehicle.controle_technique || selectedVehicle.controle_technique,
        photo: editPhotoPreview || selectedVehicle.photo,
        isTaxi: editedVehicle.isTaxi ?? selectedVehicle.isTaxi,
        date_vp: editedVehicle.date_vp || selectedVehicle.date_vp,
        isTpmr: editedVehicle.isTpmr ?? selectedVehicle.isTpmr,
        attelage: editedVehicle.attelage ?? selectedVehicle.attelage,
        frontTireSize: editedVehicle.frontTireSize || selectedVehicle.frontTireSize,
        rearTireSize: editedVehicle.rearTireSize || selectedVehicle.rearTireSize,
        engineOilType: editedVehicle.engineOilType || selectedVehicle.engineOilType,
        engineOilCapacity: editedVehicle.engineOilCapacity || selectedVehicle.engineOilCapacity,
        coolantType: editedVehicle.coolantType || selectedVehicle.coolantType,
        // Champs crédit (HT / TVA selon type)
        hasCredit: editedVehicle.hasCredit ?? selectedVehicle.hasCredit,
        creditType: editedVehicle.creditType || selectedVehicle.creditType,
        creditAmountHT: editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? (selectedVehicle.creditType === "Crédit Classique" ? selectedVehicle.creditAmount : undefined),
        creditTVA: (editedVehicle.creditType || selectedVehicle.creditType) === "Crédit-bail" ? (editedVehicle.creditTVA ?? selectedVehicle.creditTVA ?? 0) : undefined,
        creditAmount: (editedVehicle.creditType || selectedVehicle.creditType) === "Crédit Classique"
          ? (editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? editedVehicle.creditAmount ?? selectedVehicle.creditAmount ?? 0)
          : (editedVehicle.creditAmount ?? selectedVehicle.creditAmount ?? (editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? 0) + (editedVehicle.creditTVA ?? selectedVehicle.creditTVA ?? 0)),
        creditMonthlyPayment: editedVehicle.creditMonthlyPayment ?? selectedVehicle.creditMonthlyPayment,
        creditStartDate: editedVehicle.creditStartDate || selectedVehicle.creditStartDate,
        creditEndDate: editedVehicle.creditEndDate || selectedVehicle.creditEndDate,
        creditBank: editedVehicle.creditBank || selectedVehicle.creditBank,
      };
      
      updateVehicle(selectedVehicle.id, updatedVehicle);
      setSelectedVehicle(updatedVehicle);
      setEditedVehicle({});
      setEditPhotoPreview(null);
      setShowEditVehicle(false);
      toast.success("Véhicule modifié avec succès");
    }
  };

  const handleAddIntervention = async () => {
    if (
      selectedVehicle &&
      newIntervention.date &&
      newIntervention.lieu &&
      newIntervention.type &&
      newIntervention.cout &&
      newIntervention.kilometrage
    ) {
      const interventionData = {
        date: newIntervention.date,
        lieu: newIntervention.lieu,
        type: newIntervention.type,
        description: newIntervention.description || "",
        remarques: newIntervention.remarques || "",
        cout: newIntervention.cout,
        kilometrage: newIntervention.kilometrage ? Number(newIntervention.kilometrage) : undefined,
        vehiculeId: selectedVehicle.id,
        factures: [], // Sera mis à jour après upload Drive (évite stocker base64 en DB)
        vehicle_immatriculation: selectedVehicle.immatriculation ?? undefined,
        vehicle_vin: selectedVehicle.vin ?? undefined,
      };

      // Sauvegarder le lieu comme récurrent si ce n'est pas déjà le cas
      if (newIntervention.lieu && !recurringLocations.includes(newIntervention.lieu.trim())) {
        saveRecurringLocation(newIntervention.lieu);
      }

      // Créer l'intervention et récupérer son ID
      const interventionId = await addIntervention(interventionData);

      if (!interventionId) {
        // Erreur déjà affichée par addIntervention (toast). Ne pas fermer le dialog.
        return;
      }
      
      // Mise à jour véhicule : km_actuel, derniere_vidange_km, derniere_revision_km, etc.
      const km = newIntervention.kilometrage ? Number(newIntervention.kilometrage) : null;
      const typeLower = (newIntervention.type ?? "").toLowerCase();
      const vehicleUpdates: Record<string, unknown> = {};
      if (km != null && km > 0) {
        const rawKm = selectedVehicle.kmActuel ?? selectedVehicle.km ?? 0;
        const currentKmNum = typeof rawKm === "string" ? parseInt(String(rawKm).replace(/\D/g, ""), 10) || 0 : Number(rawKm) || 0;
        if (km > currentKmNum) {
          vehicleUpdates.km_actuel = km;
          vehicleUpdates.date_releve_km = new Date().toISOString().split("T")[0];
        }
        if (/\bvidange\b/.test(typeLower)) {
          vehicleUpdates.derniere_vidange_km = km;
        }
        if (/\b(revision|révision)\b/.test(typeLower)) {
          vehicleUpdates.derniere_revision_km = km;
        }
        if (/\bdistribution\b/.test(typeLower)) {
          vehicleUpdates.derniere_distribution_km = km;
        }
        if (/\bcourroie\b/.test(typeLower)) {
          vehicleUpdates.derniere_courroie_km = km;
        }
      }
      if (Object.keys(vehicleUpdates).length > 0) {
        await updateVehicle(selectedVehicle.id, vehicleUpdates).catch(() => {});
        const merged = { ...vehicleUpdates } as Record<string, unknown>;
        if (vehicleUpdates.km_actuel != null) merged.kmActuel = vehicleUpdates.km_actuel;
        setSelectedVehicle((prev) => prev ? { ...prev, ...merged } : null);
      }
      
      // Attendre un peu pour que l'intervention soit bien ajoutée dans le contexte
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // ===== UPLOAD FACTURES : Google Drive prioritaire (quota illimité), Storage en secours (1 Go) =====
      if (uploadedFactures.length > 0 && selectedVehicle.immatriculation && interventionId) {
        const storedOrg = localStorage.getItem("selectedOrg");
        const org = storedOrg ? JSON.parse(storedOrg) : null;
        const { data: { session } } = await supabase.auth.getSession();
        const orgId = org?.id ?? (selectedVehicle as { organization_id?: string })?.organization_id;
        const orgName = org?.name ?? "Organisation";
        const fmtDate = (s: string) => {
          const d = new Date(s || Date.now());
          return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
        };
        const safeGarage = (newIntervention.lieu ?? "").replace(/[/\\:*?"<>|]/g, "_").trim();
        const baseName = safeGarage ? `${fmtDate(newIntervention.date ?? "")} - Facture ${safeGarage}` : `${fmtDate(newIntervention.date ?? "")} - Facture`;
        const facturesWithNames: Array<{ nom: string; name?: string; url?: string }> = [];
        for (let fi = 0; fi < uploadedFactures.length; fi++) {
          const facture = uploadedFactures[fi];
          const ext = facture.nom?.toLowerCase().endsWith(".pdf") ? "pdf" : facture.type === "pdf" ? "pdf" : "png";
          const fileName = uploadedFactures.length === 1 ? `${baseName}.${ext}` : `${baseName}_${fi + 1}.${ext}`;
          const isDataOrBlob = facture.fichier?.startsWith("data:") || facture.fichier?.startsWith("blob:");
          if (isDataOrBlob) {
            try {
              let fileDataToSend = facture.fichier;
              if (facture.fichier.startsWith("blob:")) {
                const blobRes = await fetch(facture.fichier);
                const blob = await blobRes.blob();
                fileDataToSend = await new Promise<string>((res, rej) => {
                  const r = new FileReader();
                  r.onload = () => res(r.result as string);
                  r.onerror = rej;
                  r.readAsDataURL(blob);
                });
              }
              const mimeType = facture.type === "pdf" ? "application/pdf" : "image/png";
              let result: { fileId: string; webViewLink: string } | null = null;
              const supabaseToken = session?.access_token;
              if (supabaseToken) {
                const userDriveRes = await fetch(
                  `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/upload-facture-user`,
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${supabaseToken}`,
                      apikey: publicAnonKey,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      organizationName: orgName,
                      immatriculation: selectedVehicle.immatriculation,
                      fileName,
                      fileData: fileDataToSend,
                      mimeType,
                    }),
                  }
                );
                if (userDriveRes.ok) result = await userDriveRes.json();
                else {
                  const errBody = await userDriveRes.json().catch(() => ({})) as { error?: string };
                  const msg = errBody?.error ?? "Session ou token Drive invalide.";
                  const isQuota = userDriveRes.status === 403 || /storageQuotaExceeded|service account|storage quota/i.test(msg);
                  const hint = isQuota
                    ? "Connectez Google Drive dans Mon compte (une fois). Si l’erreur continue, mettez à jour la fonction vehicle-history-sheet dans le Dashboard Supabase avec la dernière version du code."
                    : `Allez dans Mon compte → Connecter Google Drive, puis réessayez. (${msg})`;
                  toast.error(`Facture non envoyée. ${hint}`, { duration: 12000 });
                  const fallback = await uploadFactureToSupabaseStorage(fileDataToSend, mimeType, fileName, orgId ?? "", interventionId, session?.user?.id);
                  if (fallback) {
                    result = fallback;
                    toast.info("Facture enregistrée (Supabase = 1 Go). Connectez Google Drive dans Mon compte pour plus d'espace.", { duration: 6000 });
                  } else {
                    const errBody = await userDriveRes.json().catch(() => ({})) as { error?: string };
                    toast.error("Facture non envoyée. " + (errBody?.error ?? "Connectez Google Drive dans Mon compte."), { duration: 8000 });
                  }
                }
              } else {
                const fallback = await uploadFactureToSupabaseStorage(fileDataToSend, mimeType, fileName, orgId ?? "", interventionId, session?.user?.id);
                if (fallback) {
                  result = fallback;
                  toast.info("Facture enregistrée (Supabase = 1 Go). Connectez Google Drive dans Mon compte pour plus d'espace.", { duration: 6000 });
                } else {
                  toast.error("Connectez Google Drive dans Mon compte (Supabase = 1 Go seulement).", { duration: 8000 });
                }
              }
              if (result) {
                  facturesWithNames.push({ nom: fileName, url: result.webViewLink });
                  if (orgId) {
                    await supabase.from("documents").insert({
                      name: fileName,
                      category: "Interventions",
                      type: mimeType,
                      size: "0",
                      file_key: result.fileId,
                      signed_url: result.webViewLink,
                      organization_id: orgId,
                      uploaded_by: session?.user?.id,
                      entity_type: "intervention",
                      entity_id: interventionId,
                    }).catch(() => {});
                  }
                } else {
                  facturesWithNames.push({ nom: fileName });
                  toast.error(`Impossible d'enregistrer "${fileName}". Créez le bucket "documents" dans Supabase → Storage.`);
                }
            } catch (err) {
              facturesWithNames.push({ nom: fileName });
              toast.error(`Facture "${fileName}" : ${err instanceof Error ? err.message : "Erreur"}`, { duration: 5000 });
            }
          } else {
            facturesWithNames.push({ nom: facture.nom ?? "Facture" });
          }
        }
        if (facturesWithNames.length > 0) {
          await updateIntervention(interventionId, { factures: facturesWithNames }).catch(() => {});
          const successCount = facturesWithNames.filter((f) => f.url).length;
          if (successCount > 0) {
            toast.success(
              `${successCount} facture(s) enregistrée(s). Cliquez sur le nom dans l'intervention pour l'ouvrir.`,
              { duration: 6000 }
            );
          }
        }
      }

        // 2. Créer/mettre à jour le Google Sheet avec la nouvelle intervention (appel non bloquant)
        if (selectedVehicle.immatriculation) {
          const normalizedType = newIntervention.type?.toLowerCase().trim() || "autre";
          Promise.race([
            fetch(
              `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/create-or-update`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${publicAnonKey}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  vehicleId: selectedVehicle.id,
                  immatriculation: selectedVehicle.immatriculation,
                  intervention: {
                    date: newIntervention.date,
                    type: normalizedType,
                    lieu: newIntervention.lieu,
                    kilometrage: newIntervention.kilometrage ? Number(newIntervention.kilometrage) : undefined,
                    cout: newIntervention.cout,
                    description: newIntervention.description || newIntervention.remarques || "",
                  },
                }),
              }
            ),
            new Promise<Response>((_, reject) => setTimeout(() => reject(new Error("Timeout")), 10000)),
          ])
            .then(async (sheetResponse: Response) => {
              if (sheetResponse.ok) {
                const sheetData = await sheetResponse.json() as { sheetUrl?: string };
                if (sheetData.sheetUrl && !selectedVehicle.history_sheet_url) {
                  await updateVehicle(selectedVehicle.id, { history_sheet_url: sheetData.sheetUrl });
                }
              } else {
                const errorData = await sheetResponse.json().catch(() => ({})) as { error?: string; details?: string };
                const errorMessage = errorData.error || errorData.details || "";
                if (sheetResponse.status === 507 || /quota|storage/i.test(errorMessage)) {
                  console.warn("Quota Google Drive dépassé - Sheet non créé");
                }
              }
            })
            .catch((error: Error) => {
              if (error.message !== "Timeout") {
                console.warn("Erreur mise à jour Sheet (ignoré):", error);
              }
            });
        }

      setNewIntervention({ factures: [] });
      setUploadedFactures([]);
      setShowAddIntervention(false);
      toast.success("Intervention enregistrée");
    }
  };

  const handleDeleteVehicle = (id: string) => {
    deleteVehicle(id);
    // Supprimer les interventions liées ? Idéalement oui, via cascade FK ou manuellement
    // setInterventions(interventions.filter((int) => int.vehiculeId !== id)); // handled by context
    // toast handled in context
  };

  const handleDeleteIntervention = async (id: string) => {
    await deleteIntervention(id);
    // toast handled in context
  };

  const handleFactureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const newFacture: Facture = {
            id: `fact${Date.now()}-${Math.random()}`,
            nom: file.name,
            fichier: reader.result as string,
            type: file.type.includes('pdf') ? 'pdf' : 'image',
          };
          setUploadedFactures((prev) => [...prev, newFacture]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveFacture = (id: string) => {
    setUploadedFactures(uploadedFactures.filter((f) => f.id !== id));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const { fileToWebPDataUrl } = await import('@/utils/imageWebP');
      const dataUrl = await fileToWebPDataUrl(file);
      setPhotoPreview(dataUrl);
    }
  };

  const handleEditPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const { fileToWebPDataUrl } = await import('@/utils/imageWebP');
      const dataUrl = await fileToWebPDataUrl(file);
      setEditPhotoPreview(dataUrl);
    }
  };

  const getStatusColor = (statut: Vehicle["statut"]) => {
    switch (statut) {
      case "En service":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "Maintenance":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "Disponible":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "Hors service":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl tracking-tight">Véhicules</h2>
          <p className="text-muted-foreground">Gérez votre flotte de véhicules</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowAddVehicle(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un véhicule
          </Button>
        </motion.div>
      </div>

      {/* Search Bar */}
      <Card className="p-4 shadow-3d-strong glass-morphism border-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par immatriculation, marque, modèle..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 shadow-3d-strong"
          />
        </div>
      </Card>

      {/* Vehicles Grid */}
      <div data-vehicles-container className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedVehicles.map((vehicle, index) => {
          const depensesThisMonth = getDepensesThisMonth(vehicle);
          const totalDepenses = getTotalDepenses(vehicle);
          
          return (
            <motion.div
              key={vehicle.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card3D intensity="medium">
                <Card className="relative overflow-hidden shadow-3d-strong border-2 hover:glow-effect-strong transition-all group flex flex-col" style={{ minHeight: '420px', maxHeight: '420px' }}>
                  {/* Photo en arrière-plan - image complète visible */}
                  {vehicle.photo ? (
                    <>
                      <img
                        src={vehicle.photo}
                        alt={`${vehicle.marque} ${vehicle.modele}`}
                        className="absolute inset-0 w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-500 pointer-events-none"
                        style={{ objectFit: 'contain', objectPosition: 'center' }}
                      />
                      {/* Overlay gradient seulement en bas pour la lisibilité */}
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80 pointer-events-none" />
                    </>
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center pointer-events-none">
                      <Car className="h-16 w-16 text-muted-foreground opacity-30" />
                    </div>
                  )}

                  {/* Badges en haut de la photo */}
                  <div className="relative z-10 p-2 flex-shrink-0">
                    <div className="flex items-start justify-between">
                      <Badge key={`immat-${vehicle.id}`} className="bg-purple-600/90 text-white backdrop-blur-sm border-purple-400/50 shadow-lg text-xs px-2 py-0.5">
                        {vehicle.immatriculation}
                      </Badge>
                      <div className="flex flex-col gap-1">
                        <Badge key={`status-${vehicle.id}`} variant="outline" className={`${getStatusColor(vehicle.statut)} backdrop-blur-sm border-2 shadow-lg text-xs px-2 py-0.5`}>
                          {vehicle.statut}
                        </Badge>
                        {vehicle.isTaxi && (
                          <Badge key={`taxi-${vehicle.id}`} className="bg-yellow-500/90 text-white backdrop-blur-sm border-yellow-400/50 shadow-lg text-xs px-2 py-0.5">
                            🚕 Taxi
                          </Badge>
                        )}
                        {vehicle.isTpmr && (
                          <Badge key={`tpmr-${vehicle.id}`} className="bg-blue-500/90 text-white backdrop-blur-sm border-blue-400/50 shadow-lg text-xs px-2 py-0.5">
                            ♿ TPMR
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Espace pour laisser voir l'image complète du véhicule */}
                  <div className="flex-1 relative z-0 pointer-events-none" style={{ minHeight: '100px', maxHeight: '100px' }}></div>

                  {/* Section informations en bas - comme avant */}
                  <div className="relative z-20 p-3 space-y-2 bg-black/70 backdrop-blur-md flex-shrink-0 mt-auto" style={{ position: 'relative', zIndex: 20 }}>
                    <div>
                      <h3 className="font-bold text-lg text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-blue-300 to-purple-300">
                        {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)} {vehicle.couleur && `(${formatTitleCase(vehicle.couleur)})`}
                      </h3>
                      <p className="text-xs text-blue-200 font-medium">{formatTitleCase(vehicle.type)}</p>
                    </div>

                    <div className="space-y-1 text-xs">
                      {vehicle.chauffeur && (
                        <div className="flex items-center gap-1.5 text-purple-200">
                          <User className="h-3 w-3 text-purple-300" />
                          <span className="font-medium truncate">{formatNomFamille(vehicle.chauffeur)}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-blue-200">
                        <Gauge className="h-3 w-3 text-blue-300" />
                        <span className="font-medium">
                          {formatKilometrage(vehicle.kmActuel || vehicle.km)} km
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-purple-200">
                        <Euro className="h-3 w-3 text-purple-300" />
                        <span className="font-medium">Dépenses: {depensesThisMonth.toLocaleString()} €</span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-white/20" style={{ position: 'relative', zIndex: 21 }}>
                      <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="flex-1" style={{ position: 'relative', zIndex: 22 }}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full shadow-3d-strong bg-purple-600/80 hover:bg-purple-600 text-white border-purple-400/50 backdrop-blur-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVehicle(vehicle);
                          }}
                          style={{ position: 'relative', zIndex: 23 }}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Voir
                        </Button>
                      </motion.div>
                      <div style={{ position: 'relative', zIndex: 22 }}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="shadow-3d-strong bg-blue-600/80 hover:bg-blue-600 text-white border-blue-400/50 backdrop-blur-sm"
                              onClick={(e) => e.stopPropagation()}
                              style={{ position: 'relative', zIndex: 23 }}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="shadow-3d-strong" style={{ zIndex: 9999 }}>
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVehicle(vehicle);
                              setEditedVehicle(vehicle);
                              setEditPhotoPreview(vehicle.photo || null);
                              setShowEditVehicle(true);
                            }}>
                              <Edit className="mr-2 h-4 w-4" />
                              Modifier
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteVehicle(vehicle.id);
                              }}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {filteredVehicles.length > vehiclesPerPage && (
        <div className="flex items-center justify-between mt-6">
          <div className="text-sm text-muted-foreground">
            Affichage de {startIndex + 1} à {Math.min(endIndex, filteredVehicles.length)} sur {filteredVehicles.length} véhicule{filteredVehicles.length > 1 ? 's' : ''}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="shadow-3d-strong"
            >
              <ChevronLeft className="h-4 w-4" />
              Précédent
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    className="shadow-3d-strong min-w-[40px]"
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="shadow-3d-strong"
            >
              Suivant
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredVehicles.length === 0 && (
        <Card className="p-12 text-center shadow-3d-strong glass-morphism border-2">
          <Car className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">
            {searchQuery ? "Aucun véhicule trouvé" : "Aucun véhicule pour le moment"}
          </p>
          {!searchQuery && (
            <Button
              className="mt-4 shadow-3d-strong hover:glow-effect-strong"
              onClick={() => setShowAddVehicle(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajouter un véhicule
            </Button>
          )}
        </Card>
      )}

      {/* Guide création manuelle (507 quota) */}
      <Dialog open={showManualSetupGuide} onOpenChange={(open) => { setShowManualSetupGuide(open); if (!open) setManualSetupGuideFolderUrl(null); }}>
        <DialogContent className="shadow-3d-strong max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {manualSetupGuideFolderUrl ? "Dossiers créés — créez le fichier « Historique »" : "Créer l’historique manuellement (quota dépassé)"}
            </DialogTitle>
            <DialogDescription>
              {manualSetupGuideFolderUrl
                ? "Le dossier du véhicule a été créé. Ouvrez-le, créez un Google Sheet nommé « Historique », partagez-le avec le compte de service (Éditeur), puis recliquez sur « Ouvrir / Créer l’historique »."
                : "Créez la structure dans votre Google Drive puis partagez avec le compte de service."}
            </DialogDescription>
          </DialogHeader>
          {manualSetupGuideFolderUrl ? (
            <div className="space-y-3">
              <Button
                asChild
                className="w-full"
              >
                <a href={manualSetupGuideFolderUrl} target="_blank" rel="noopener noreferrer">
                  Ouvrir le dossier du véhicule ({manualSetupGuideImmat ?? ""})
                </a>
              </Button>
              <p className="text-xs text-muted-foreground">
                Dans ce dossier : Nouveau → Google Sheets → nommez le fichier <strong>Historique</strong> → partagez avec le compte de service (Éditeur).
              </p>
            </div>
          ) : (
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>Dans Google Drive : dossier <strong>Racine</strong> (celui dont l’ID est dans <code className="text-xs bg-muted px-1 rounded">PARENT_FOLDER_ID</code>).</li>
              <li>Créez : <strong>[Nom de votre org]</strong> → <strong>Historique interventions</strong> → <strong>{manualSetupGuideImmat ?? "[IMMAT]"}</strong>.</li>
              <li>Dans le dossier <strong>{manualSetupGuideImmat ?? "[IMMAT]"}</strong>, créez un Google Sheet nommé exactement <strong>Historique</strong>. Les factures y sont aussi enregistrées (Drive OAuth utilisateur).</li>
              <li>Partagez ce fichier (ou le dossier) avec l’email du <strong>compte de service</strong> en <strong>Éditeur</strong>.</li>
              <li>Recliquez sur « Ouvrir / Créer l’historique » : l’app utilisera ce fichier et ajoutera les lignes.</li>
            </ol>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowManualSetupGuide(false); setManualSetupGuideFolderUrl(null); }}>J’ai compris</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Historique des entretiens (Sheet) */}
      {selectedVehicle && (
        <VehicleMaintenanceHistory
          open={showMaintenanceHistory}
          onOpenChange={setShowMaintenanceHistory}
          vehicleId={selectedVehicle.id}
          vehicleLabel={`${selectedVehicle.immatriculation ?? ""} – ${formatTitleCase(selectedVehicle.marque)} ${formatTitleCase(selectedVehicle.modele)}`.trim()}
          interventions={interventions}
          onOpenFactureDocument={async (storagePath) => {
            const { data } = await supabase.storage.from("documents").createSignedUrl(storagePath, 60 * 60);
            if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener,noreferrer");
          }}
        />
      )}

      {/* Scanner Facture Dialog */}
      <Dialog open={showScanFactureDialog} onOpenChange={setShowScanFactureDialog}>
        <DialogContent className="shadow-3d-strong max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileScan className="h-5 w-5" />
              Scanner une facture
            </DialogTitle>
            <DialogDescription>
              {selectedVehicle
                ? `Véhicule : ${selectedVehicle.immatriculation ?? ""} – ${formatTitleCase(selectedVehicle.marque ?? "")} ${formatTitleCase(selectedVehicle.modele ?? "")}`.trim()
                : "Sélectionnez un véhicule puis choisissez une image de facture. L'IA extrait date, km, garage, montants et crée l'entrée d'entretien."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {!scanFactureResult ? (
              <div className="flex flex-col items-center gap-3">
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  disabled={scanFactureLoading}
                  onClick={() => scanFactureInputRef.current?.click()}
                >
                  {scanFactureLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyse en cours…
                    </>
                  ) : (
                    <>
                      <FileScan className="h-4 w-4" />
                      Choisir une image de facture
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <>
                <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
                  {scanFactureResult.date && <p><span className="text-muted-foreground">Date :</span> {scanFactureResult.date}</p>}
                  {scanFactureResult.kilometrage != null && <p><span className="text-muted-foreground">Kilométrage :</span> {formatKilometrage(scanFactureResult.kilometrage)} km</p>}
                  {scanFactureResult.garageName && <p><span className="text-muted-foreground">Garage :</span> {scanFactureResult.garageName}</p>}
                  {(scanFactureResult.amountHT != null || scanFactureResult.tvaAmount != null) && (
                    <p><span className="text-muted-foreground">HT / TVA :</span> {scanFactureResult.amountHT != null ? `${scanFactureResult.amountHT.toFixed(2)} €` : "—"} / {scanFactureResult.tvaAmount != null ? `${scanFactureResult.tvaAmount.toFixed(2)} €` : "—"}</p>
                  )}
                  {scanFactureResult.description && <p><span className="text-muted-foreground">Travaux :</span> {scanFactureResult.description}</p>}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setScanFactureResult(null); setScanFactureFile(null); }} disabled={scanFactureCreating}>
                    Changer de fichier
                  </Button>
                  <Button onClick={handleConfirmScanFacture} disabled={scanFactureCreating}>
                    {scanFactureCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {scanFactureCreating ? "Création…" : "Créer l'entrée d'entretien"}
                  </Button>
                </DialogFooter>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Vehicle Dialog */}
      <Dialog open={showAddVehicle} onOpenChange={setShowAddVehicle}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ajouter un nouveau véhicule</DialogTitle>
            <DialogDescription>
              Renseignez les informations du véhicule
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Photo Upload */}
            <div className="space-y-2">
              <Label>Photo du véhicule</Label>
              <div className="border-2 border-dashed rounded-xl p-6 text-center hover:border-primary transition-colors cursor-pointer shadow-3d-strong glass-morphism">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="photo-upload"
                />
                <label htmlFor="photo-upload" className="cursor-pointer">
                  {photoPreview ? (
                    <div className="relative">
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={(e) => {
                          e.preventDefault();
                          setPhotoPreview(null);
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-2">
                        Cliquez pour ajouter une photo
                      </p>
                      <p className="text-xs text-muted-foreground">
                        JPG, PNG jusqu'à 10MB
                      </p>
                      <p className="text-xs text-primary font-medium mt-1">
                        Dimensions recommandées : 800px × 420px
                      </p>
                    </>
                  )}
                </label>
              </div>
            </div>

            <input
              ref={scanInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-hidden
              onChange={handleScanVehiclePhoto}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="immatriculation">Immatriculation *</Label>
                <Input
                  id="immatriculation"
                  placeholder="ABC-123-FR"
                  value={newVehicle.immatriculation || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, immatriculation: formatImmatriculation(e.target.value) })}
                  className="shadow-3d-strong"
                  maxLength={9}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="marque">Marque *</Label>
                <Input
                  id="marque"
                  placeholder="RENAULT"
                  value={newVehicle.marque || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, marque: formatUpperCase(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isScanning}
                onClick={() => scanInputRef.current?.click()}
                className="gap-2"
              >
                {isScanning ? "Scan en cours…" : "Scanner véhicule"}
                <ImageIcon className="h-4 w-4" aria-hidden />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="modele">Modèle *</Label>
                <Input
                  id="modele"
                  placeholder="Master"
                  value={newVehicle.modele || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, modele: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="finition">Finition</Label>
                <Input
                  id="finition"
                  placeholder="Gti, Sport, Executive..."
                  value={newVehicle.finition || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, finition: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="couleur">Couleur</Label>
                <Input
                  id="couleur"
                  placeholder="Noir, Blanc, Gris..."
                  value={newVehicle.couleur || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, couleur: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="annee_mise_circulation">Année *</Label>
                <Input
                  id="annee_mise_circulation"
                  type="number"
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  value={newVehicle.annee_mise_circulation || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, annee_mise_circulation: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nombre_places">Nombre de places</Label>
                <Input
                  id="nombre_places"
                  type="number"
                  placeholder="5"
                  value={newVehicle.nombre_places || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, nombre_places: parseInt(e.target.value) || 0 })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="km">Kilométrage</Label>
                <Input
                  id="km"
                  type="text"
                  placeholder="0"
                  value={newVehicle.km ? newVehicle.km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ""}
                  onChange={(e) => {
                    const rawValue = e.target.value.replace(/\s/g, '');
                    const numericValue = rawValue.replace(/\D/g, '');
                    setNewVehicle({ ...newVehicle, km: numericValue || "0" });
                  }}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date_releve_km">Date de relevé du kilométrage</Label>
                <Input
                  id="date_releve_km"
                  type="date"
                  value={newVehicle.date_releve_km || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, date_releve_km: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vin">VIN (17 caractères)</Label>
                <Input
                  id="vin"
                  type="text"
                  placeholder="Ex: WVWZZZ3CZWE123456"
                  maxLength={17}
                  value={newVehicle.vin || ""}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
                    setNewVehicle({ ...newVehicle, vin: v.slice(0, 17) });
                  }}
                  className="shadow-3d-strong font-mono"
                />
                {newVehicle.vin && newVehicle.vin.length !== 17 && (
                  <p className="text-xs text-amber-600">Le VIN doit contenir exactement 17 caractères (lettres sauf I,O,Q et chiffres).</p>
                )}
              </div>
            </div>

            {/* Section: Kilométrages des dernières interventions */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Kilométrages des dernières interventions</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="derniere_revision_km">Dernière révision (km)</Label>
                  <Input
                    id="derniere_revision_km"
                    type="number"
                    placeholder="40000"
                    value={newVehicle.derniere_revision_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, derniere_revision_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="derniere_distribution_km">Dernière distribution (km)</Label>
                  <Input
                    id="derniere_distribution_km"
                    type="number"
                    placeholder="30000"
                    value={newVehicle.derniere_distribution_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, derniere_distribution_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="derniere_courroie_km">Dernière courroie (km)</Label>
                  <Input
                    id="derniere_courroie_km"
                    type="number"
                    placeholder="55000"
                    value={newVehicle.derniere_courroie_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, derniere_courroie_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Intervalles d'entretien */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">⚙️ Intervalles d'entretien (km)</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Configurez les intervalles entre chaque type d'entretien
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="intervalle_vidange_km">Intervalle vidange</Label>
                  <Input
                    id="intervalle_vidange_km"
                    type="number"
                    placeholder="15000"
                    value={newVehicle.intervalle_vidange_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, intervalle_vidange_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intervalle_distribution_km">Intervalle distribution</Label>
                  <Input
                    id="intervalle_distribution_km"
                    type="number"
                    placeholder="100000"
                    value={newVehicle.intervalle_distribution_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, intervalle_distribution_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intervalle_courroie_km">Intervalle courroie</Label>
                  <Input
                    id="intervalle_courroie_km"
                    type="number"
                    placeholder="60000"
                    value={newVehicle.intervalle_courroie_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, intervalle_courroie_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intervalle_revision_km">Intervalle révision</Label>
                  <Input
                    id="intervalle_revision_km"
                    type="number"
                    placeholder="15000"
                    value={newVehicle.intervalle_revision_km || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, intervalle_revision_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Dates spécifiques */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">📅 Dates spécifiques</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="controle_technique">Prochain contrôle technique</Label>
                  <Input
                    id="controle_technique"
                    type="date"
                    value={newVehicle.controle_technique || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, controle_technique: e.target.value })}
                    className="shadow-3d-strong"
                  />
                </div>
                {newVehicle.isTaxi && (
                  <div className="space-y-2">
                    <Label htmlFor="date_vp">Date de la visite périodique</Label>
                    <Input
                      id="date_vp"
                      type="date"
                      value={newVehicle.date_vp || ""}
                      onChange={(e) => setNewVehicle({ ...newVehicle, date_vp: e.target.value })}
                      className="shadow-3d-strong"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Section: Options */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Options</h4>
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isTaxi"
                    checked={newVehicle.isTaxi || false}
                    onChange={(e) => setNewVehicle({ ...newVehicle, isTaxi: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="isTaxi" className="cursor-pointer">Est-ce un taxi ?</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isTpmr"
                    checked={newVehicle.isTpmr || false}
                    onChange={(e) => setNewVehicle({ ...newVehicle, isTpmr: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="isTpmr" className="cursor-pointer">Véhicule équipé TPMR</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="attelage"
                    checked={newVehicle.attelage || false}
                    onChange={(e) => setNewVehicle({ ...newVehicle, attelage: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="attelage" className="cursor-pointer">Attelage</Label>
                </div>
              </div>
            </div>

            {/* Section: Pneus */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Pneus</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="frontTireSize">Dimension pneus avant</Label>
                  <Input
                    id="frontTireSize"
                    placeholder="225/55 R16"
                    value={newVehicle.frontTireSize || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, frontTireSize: formatTireDimension(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rearTireSize">Dimension pneus arrière</Label>
                  <Input
                    id="rearTireSize"
                    placeholder="225/55 R16"
                    value={newVehicle.rearTireSize || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, rearTireSize: formatTireDimension(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Huile moteur */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Huile moteur</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="engineOilType">Type d'huile moteur</Label>
                  <Input
                    id="engineOilType"
                    placeholder="Synthétique"
                    value={newVehicle.engineOilType || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, engineOilType: formatCapitalize(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="engineOilCapacity">Capacité d'huile moteur</Label>
                  <Input
                    id="engineOilCapacity"
                    placeholder="5L"
                    value={newVehicle.engineOilCapacity || ""}
                    onChange={(e) => setNewVehicle({ ...newVehicle, engineOilCapacity: formatOilCapacity(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Liquide de refroidissement */}
            <div className="border-t pt-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="coolantType">LIQUIDE DE REFROIDISSEMENT</Label>
                <Input
                  id="coolantType"
                  placeholder="LIQUIDE DE REFROIDISSEMENT"
                  value={newVehicle.coolantType || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, coolantType: e.target.value.toUpperCase() })}
                  className="shadow-3d-strong uppercase"
                  style={{ textTransform: 'uppercase' }}
                />
              </div>
            </div>

            {/* Section: Crédit */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="checkbox"
                  id="hasCredit"
                  checked={newVehicle.hasCredit || false}
                  onChange={(e) => setNewVehicle({ ...newVehicle, hasCredit: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="hasCredit" className="font-medium cursor-pointer">Crédit en cours</Label>
              </div>

              {newVehicle.hasCredit && (
                <div className="space-y-4 pl-6 border-l-2 border-blue-500/30">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="creditType">Type de crédit *</Label>
                      <select
                        id="creditType"
                        value={newVehicle.creditType || ""}
                        onChange={(e) => {
                          const type = e.target.value as "Crédit Classique" | "Crédit-bail";
                          const ht = newVehicle.creditAmountHT ?? newVehicle.creditAmount ?? 0;
                          if (type === "Crédit Classique") {
                            setNewVehicle({ ...newVehicle, creditType: type, creditTVA: undefined, creditAmount: ht, creditAmountHT: ht });
                          } else {
                            const tva = Math.round(ht * 0.2 * 100) / 100;
                            setNewVehicle({ ...newVehicle, creditType: type, creditAmountHT: ht, creditTVA: tva, creditAmount: ht + tva });
                          }
                        }}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background shadow-3d-strong"
                      >
                        <option value="">Sélectionner...</option>
                        <option value="Crédit Classique">Crédit Classique</option>
                        <option value="Crédit-bail">Crédit-bail</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="creditBank">Banque</Label>
                      <Input
                        id="creditBank"
                        placeholder="Nom de la banque"
                        value={newVehicle.creditBank || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                          setNewVehicle({ ...newVehicle, creditBank: capitalized });
                        }}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="creditAmountHT">Montant HT (€)</Label>
                      <Input
                        id="creditAmountHT"
                        type="number"
                        placeholder="25000"
                        step="0.01"
                        value={newVehicle.creditAmountHT ?? newVehicle.creditAmount ?? ""}
                        onChange={(e) => {
                          const ht = parseFloat(e.target.value) || 0;
                          const isBail = newVehicle.creditType === "Crédit-bail";
                          const tvaDefault = Math.round(ht * 0.2 * 100) / 100;
                          setNewVehicle({
                            ...newVehicle,
                            creditAmountHT: ht,
                            creditTVA: isBail ? tvaDefault : undefined,
                            creditAmount: isBail ? ht + tvaDefault : ht,
                          });
                        }}
                        className="shadow-3d-strong"
                      />
                    </div>

                    {newVehicle.creditType === "Crédit-bail" && (
                      <div className="space-y-2">
                        <Label htmlFor="creditTVA">TVA (€) – modifiable</Label>
                        <Input
                          id="creditTVA"
                          type="number"
                          placeholder="5000"
                          step="0.01"
                          value={newVehicle.creditTVA ?? (newVehicle.creditAmountHT != null ? Math.round((newVehicle.creditAmountHT ?? 0) * 0.2 * 100) / 100 : "") ?? ""}
                          onChange={(e) => {
                            const tva = parseFloat(e.target.value) || 0;
                            const ht = newVehicle.creditAmountHT ?? 0;
                            setNewVehicle({
                              ...newVehicle,
                              creditTVA: tva,
                              creditAmount: ht + tva,
                            });
                          }}
                          className="shadow-3d-strong"
                        />
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="creditMonthlyPayment">Mensualité (€)</Label>
                      <Input
                        id="creditMonthlyPayment"
                        type="number"
                        placeholder="350"
                        value={newVehicle.creditMonthlyPayment || ""}
                        onChange={(e) => setNewVehicle({ ...newVehicle, creditMonthlyPayment: parseFloat(e.target.value) || 0 })}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="creditStartDate">Date de début</Label>
                      <Input
                        id="creditStartDate"
                        type="date"
                        value={newVehicle.creditStartDate || ""}
                        onChange={(e) => setNewVehicle({ ...newVehicle, creditStartDate: e.target.value })}
                        className="shadow-3d-strong"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="creditEndDate">Date de fin</Label>
                      <Input
                        id="creditEndDate"
                        type="date"
                        value={newVehicle.creditEndDate || ""}
                        onChange={(e) => setNewVehicle({ ...newVehicle, creditEndDate: e.target.value })}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  {/* Solde calculé automatiquement */}
                  {newVehicle.creditAmount && newVehicle.creditMonthlyPayment && newVehicle.creditStartDate && (
                    <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-blue-400">Solde restant :</span>
                        <span className="text-2xl font-bold text-blue-400">
                          {(() => {
                            const startDate = new Date(newVehicle.creditStartDate);
                            const today = new Date();
                            const monthsPassed = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)));
                            const paidAmount = monthsPassed * (newVehicle.creditMonthlyPayment || 0);
                            const remaining = Math.max(0, (newVehicle.creditAmount || 0) - paidAmount);
                            return remaining.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                          })()}
                          {' '}€
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Calculé automatiquement selon les mensualités écoulées depuis le début
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section: Champs personnalisés */}
            <CustomFieldsEditor
              fields={customFields}
              onChange={setCustomFields}
              userRole={userRole}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowAddVehicle(false);
              setCustomFields([]);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleAddVehicle}
              disabled={!newVehicle.immatriculation || !newVehicle.marque || !newVehicle.modele}
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Vehicle Dialog */}
      <Dialog open={showEditVehicle} onOpenChange={setShowEditVehicle}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
            <DialogTitle>Modifier le véhicule</DialogTitle>
            <DialogDescription>
              Modifiez les informations du véhicule
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 px-6 py-4 overflow-y-auto flex-1 min-h-0">
            {/* Photo Upload */}
            <div className="space-y-2">
              <Label>Photo du véhicule</Label>
              <div className="border-2 border-dashed rounded-xl p-6 text-center hover:border-primary transition-colors cursor-pointer shadow-3d-strong glass-morphism">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleEditPhotoUpload}
                  className="hidden"
                  id="edit-photo-upload"
                />
                <label htmlFor="edit-photo-upload" className="cursor-pointer">
                  {editPhotoPreview ? (
                    <div className="relative">
                      <img
                        src={editPhotoPreview}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={(e) => {
                          e.preventDefault();
                          setEditPhotoPreview(null);
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground mb-2">
                        Cliquez pour ajouter une photo
                      </p>
                      <p className="text-xs text-muted-foreground">
                        JPG, PNG jusqu'à 10MB
                      </p>
                      <p className="text-xs text-primary font-medium mt-1">
                        Dimensions recommandées : 800px × 420px
                      </p>
                    </>
                  )}
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-immatriculation">Immatriculation *</Label>
                <Input
                  id="edit-immatriculation"
                  placeholder="ABC-123-FR"
                  value={editedVehicle.immatriculation || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, immatriculation: formatImmatriculation(e.target.value) })}
                  className="shadow-3d-strong"
                  maxLength={9}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-marque">Marque *</Label>
                <Input
                  id="edit-marque"
                  placeholder="RENAULT"
                  value={editedVehicle.marque || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, marque: formatUpperCase(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-modele">Modèle *</Label>
                <Input
                  id="edit-modele"
                  placeholder="Master"
                  value={editedVehicle.modele || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, modele: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-annee_mise_circulation">Année *</Label>
                <Input
                  id="edit-annee_mise_circulation"
                  type="number"
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  value={editedVehicle.annee_mise_circulation || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, annee_mise_circulation: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-finition">Finition</Label>
                <Input
                  id="edit-finition"
                  placeholder="Gti, Sport, Executive..."
                  value={editedVehicle.finition || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, finition: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-couleur">Couleur</Label>
                <Input
                  id="edit-couleur"
                  placeholder="Noir, Blanc, Gris..."
                  value={editedVehicle.couleur || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, couleur: formatCapitalize(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-nombre_places">Nombre de places</Label>
                <Input
                  id="edit-nombre_places"
                  type="number"
                  placeholder="5"
                  value={editedVehicle.nombre_places || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, nombre_places: parseInt(e.target.value) || 0 })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-km">Kilométrage</Label>
                <Input
                  id="edit-km"
                  type="text"
                  placeholder="0"
                  value={editedVehicle.km ? editedVehicle.km.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ""}
                  onChange={(e) => {
                    const rawValue = e.target.value.replace(/\s/g, '');
                    const numericValue = rawValue.replace(/\D/g, '');
                    setEditedVehicle({ ...editedVehicle, km: numericValue || "0" });
                  }}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-date_releve_km">Date de relevé du kilométrage</Label>
                <Input
                  id="edit-date_releve_km"
                  type="date"
                  value={editedVehicle.date_releve_km || selectedVehicle?.date_releve_km || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, date_releve_km: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-vin">VIN (17 caractères)</Label>
                <Input
                  id="edit-vin"
                  type="text"
                  placeholder="Ex: WVWZZZ3CZWE123456"
                  maxLength={17}
                  value={editedVehicle.vin ?? selectedVehicle?.vin ?? ""}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
                    setEditedVehicle({ ...editedVehicle, vin: v.slice(0, 17) });
                  }}
                  className="shadow-3d-strong font-mono"
                />
                {(editedVehicle.vin ?? selectedVehicle?.vin) && (editedVehicle.vin ?? selectedVehicle?.vin)?.length !== 17 && (
                  <p className="text-xs text-amber-600">Le VIN doit contenir exactement 17 caractères.</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-controle_technique">Prochain contrôle technique</Label>
                <Input
                  id="edit-controle_technique"
                  type="date"
                  value={editedVehicle.controle_technique || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, controle_technique: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            {/* Section: Kilométrages des dernières interventions */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Kilométrages des dernières interventions</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-derniere_revision_km">Dernière révision (km)</Label>
                  <Input
                    id="edit-derniere_revision_km"
                    type="number"
                    placeholder="40000"
                    value={editedVehicle.derniere_revision_km ?? selectedVehicle?.derniere_revision_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, derniere_revision_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-derniere_distribution_km">Dernière distribution (km)</Label>
                  <Input
                    id="edit-derniere_distribution_km"
                    type="number"
                    placeholder="30000"
                    value={editedVehicle.derniere_distribution_km ?? selectedVehicle?.derniere_distribution_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, derniere_distribution_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-derniere_courroie_km">Dernière courroie (km)</Label>
                  <Input
                    id="edit-derniere_courroie_km"
                    type="number"
                    placeholder="55000"
                    value={editedVehicle.derniere_courroie_km ?? selectedVehicle?.derniere_courroie_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, derniere_courroie_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Intervalles d'entretien */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">⚙️ Intervalles d'entretien (km)</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Configurez les intervalles entre chaque type d'entretien
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-intervalle_vidange_km">Intervalle vidange</Label>
                  <Input
                    id="edit-intervalle_vidange_km"
                    type="number"
                    placeholder="15000"
                    value={editedVehicle.intervalle_vidange_km ?? selectedVehicle?.intervalle_vidange_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, intervalle_vidange_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-intervalle_distribution_km">Intervalle distribution</Label>
                  <Input
                    id="edit-intervalle_distribution_km"
                    type="number"
                    placeholder="100000"
                    value={editedVehicle.intervalle_distribution_km ?? selectedVehicle?.intervalle_distribution_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, intervalle_distribution_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-intervalle_courroie_km">Intervalle courroie</Label>
                  <Input
                    id="edit-intervalle_courroie_km"
                    type="number"
                    placeholder="60000"
                    value={editedVehicle.intervalle_courroie_km ?? selectedVehicle?.intervalle_courroie_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, intervalle_courroie_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-intervalle_revision_km">Intervalle révision</Label>
                  <Input
                    id="edit-intervalle_revision_km"
                    type="number"
                    placeholder="15000"
                    value={editedVehicle.intervalle_revision_km ?? selectedVehicle?.intervalle_revision_km ?? ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, intervalle_revision_km: parseInt(e.target.value) || 0 })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Options */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Options</h4>
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-isTaxi"
                    checked={editedVehicle.isTaxi || false}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, isTaxi: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="edit-isTaxi" className="cursor-pointer">Est-ce un taxi ?</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-isTpmr"
                    checked={editedVehicle.isTpmr || false}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, isTpmr: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="edit-isTpmr" className="cursor-pointer">Véhicule équipé TPMR</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-attelage"
                    checked={editedVehicle.attelage || false}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, attelage: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="edit-attelage" className="cursor-pointer">Attelage</Label>
                </div>
              </div>
              {editedVehicle.isTaxi && (
                <div className="mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-date_vp">Date VP (Visite Périodique)</Label>
                    <Input
                      id="edit-date_vp"
                      type="date"
                      value={editedVehicle.date_vp || ""}
                      onChange={(e) => setEditedVehicle({ ...editedVehicle, date_vp: e.target.value })}
                      className="shadow-3d-strong"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Section: Pneus */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Pneus</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-frontTireSize">Dimension pneus avant</Label>
                  <Input
                    id="edit-frontTireSize"
                    placeholder="225/55 R16"
                    value={editedVehicle.frontTireSize || ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, frontTireSize: formatTireDimension(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-rearTireSize">Dimension pneus arrière</Label>
                  <Input
                    id="edit-rearTireSize"
                    placeholder="225/55 R16"
                    value={editedVehicle.rearTireSize || ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, rearTireSize: formatTireDimension(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Huile moteur */}
            <div className="border-t pt-4 mt-4">
              <h4 className="font-medium mb-3">Huile moteur</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-engineOilType">Type d'huile moteur</Label>
                  <Input
                    id="edit-engineOilType"
                    placeholder="Synthétique"
                    value={editedVehicle.engineOilType || ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, engineOilType: formatCapitalize(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-engineOilCapacity">Capacité d'huile moteur</Label>
                  <Input
                    id="edit-engineOilCapacity"
                    placeholder="5L"
                    value={editedVehicle.engineOilCapacity || ""}
                    onChange={(e) => setEditedVehicle({ ...editedVehicle, engineOilCapacity: formatOilCapacity(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>
            </div>

            {/* Section: Liquide de refroidissement */}
            <div className="border-t pt-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="edit-coolantType">LIQUIDE DE REFROIDISSEMENT</Label>
                <Input
                  id="edit-coolantType"
                  placeholder="LIQUIDE DE REFROIDISSEMENT"
                  value={editedVehicle.coolantType || ""}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, coolantType: e.target.value.toUpperCase() })}
                  className="shadow-3d-strong uppercase"
                  style={{ textTransform: 'uppercase' }}
                />
              </div>
            </div>

            {/* Section: Crédit */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="checkbox"
                  id="edit-hasCredit"
                  checked={editedVehicle.hasCredit || false}
                  onChange={(e) => setEditedVehicle({ ...editedVehicle, hasCredit: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="edit-hasCredit" className="font-medium cursor-pointer">Crédit en cours</Label>
              </div>

              {editedVehicle.hasCredit && (
                <div className="space-y-4 pl-6 border-l-2 border-blue-500/30">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-creditType">Type de crédit *</Label>
                      <select
                        id="edit-creditType"
                        value={editedVehicle.creditType || ""}
                        onChange={(e) => {
                          const type = e.target.value as "Crédit Classique" | "Crédit-bail";
                          const ht = editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? editedVehicle.creditAmount ?? selectedVehicle.creditAmount ?? 0;
                          if (type === "Crédit Classique") {
                            setEditedVehicle({ ...editedVehicle, creditType: type, creditTVA: undefined, creditAmount: ht, creditAmountHT: ht });
                          } else {
                            const tva = Math.round(ht * 0.2 * 100) / 100;
                            setEditedVehicle({ ...editedVehicle, creditType: type, creditAmountHT: ht, creditTVA: tva, creditAmount: ht + tva });
                          }
                        }}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background shadow-3d-strong"
                      >
                        <option value="">Sélectionner...</option>
                        <option value="Crédit Classique">Crédit Classique</option>
                        <option value="Crédit-bail">Crédit-bail</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-creditBank">Banque</Label>
                      <Input
                        id="edit-creditBank"
                        placeholder="Nom de la banque"
                        value={editedVehicle.creditBank || ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                          setEditedVehicle({ ...editedVehicle, creditBank: capitalized });
                        }}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-creditAmountHT">Montant HT (€)</Label>
                      <Input
                        id="edit-creditAmountHT"
                        type="number"
                        placeholder="25000"
                        step="0.01"
                        value={editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? editedVehicle.creditAmount ?? selectedVehicle.creditAmount ?? ""}
                        onChange={(e) => {
                          const ht = parseFloat(e.target.value) || 0;
                          const isBail = editedVehicle.creditType === "Crédit-bail" || selectedVehicle.creditType === "Crédit-bail";
                          const currentTva = editedVehicle.creditTVA ?? selectedVehicle.creditTVA ?? Math.round(ht * 0.2 * 100) / 100;
                          setEditedVehicle({
                            ...editedVehicle,
                            creditAmountHT: ht,
                            creditTVA: isBail ? currentTva : undefined,
                            creditAmount: isBail ? ht + currentTva : ht,
                          });
                        }}
                        className="shadow-3d-strong"
                      />
                    </div>

                    {(editedVehicle.creditType === "Crédit-bail" || selectedVehicle.creditType === "Crédit-bail") && (
                      <div className="space-y-2">
                        <Label htmlFor="edit-creditTVA">TVA (€) – modifiable</Label>
                        <Input
                          id="edit-creditTVA"
                          type="number"
                          placeholder="5000"
                          step="0.01"
                          value={editedVehicle.creditTVA ?? selectedVehicle.creditTVA ?? ""}
                          onChange={(e) => {
                            const tva = parseFloat(e.target.value) || 0;
                            const ht = editedVehicle.creditAmountHT ?? selectedVehicle.creditAmountHT ?? editedVehicle.creditAmount ?? selectedVehicle.creditAmount ?? 0;
                            setEditedVehicle({ ...editedVehicle, creditTVA: tva, creditAmount: ht + tva });
                          }}
                          className="shadow-3d-strong"
                        />
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="edit-creditMonthlyPayment">Mensualité (€)</Label>
                      <Input
                        id="edit-creditMonthlyPayment"
                        type="number"
                        placeholder="350"
                        value={editedVehicle.creditMonthlyPayment || ""}
                        onChange={(e) => setEditedVehicle({ ...editedVehicle, creditMonthlyPayment: parseFloat(e.target.value) || 0 })}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-creditStartDate">Date de début</Label>
                      <Input
                        id="edit-creditStartDate"
                        type="date"
                        value={editedVehicle.creditStartDate || ""}
                        onChange={(e) => setEditedVehicle({ ...editedVehicle, creditStartDate: e.target.value })}
                        className="shadow-3d-strong"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-creditEndDate">Date de fin</Label>
                      <Input
                        id="edit-creditEndDate"
                        type="date"
                        value={editedVehicle.creditEndDate || ""}
                        onChange={(e) => setEditedVehicle({ ...editedVehicle, creditEndDate: e.target.value })}
                        className="shadow-3d-strong"
                      />
                    </div>
                  </div>

                  {/* Solde calculé automatiquement */}
                  {editedVehicle.creditAmount && editedVehicle.creditMonthlyPayment && editedVehicle.creditStartDate && (
                    <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-blue-400">Solde restant :</span>
                        <span className="text-2xl font-bold text-blue-400">
                          {(() => {
                            const startDate = new Date(editedVehicle.creditStartDate);
                            const today = new Date();
                            const monthsPassed = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)));
                            const paidAmount = monthsPassed * (editedVehicle.creditMonthlyPayment || 0);
                            const remaining = Math.max(0, (editedVehicle.creditAmount || 0) - paidAmount);
                            return remaining.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                          })()}
                          {' '}€
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Calculé automatiquement selon les mensualités écoulées depuis le début
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="px-6 pb-6 pt-4 flex-shrink-0 border-t">
            <Button variant="outline" onClick={() => {
              setShowEditVehicle(false);
              setEditedVehicle({});
              setEditPhotoPreview(null);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleEditVehicle}
              disabled={!editedVehicle.immatriculation || !editedVehicle.marque || !editedVehicle.modele}
            >
              <Edit className="mr-2 h-4 w-4" />
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Intervention Dialog */}
      <Dialog open={showAddIntervention} onOpenChange={setShowAddIntervention}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ajouter une intervention</DialogTitle>
            <DialogDescription>
              {selectedVehicle 
                ? `Enregistrer une nouvelle intervention pour ${selectedVehicle.immatriculation}`
                : "Sélectionnez un véhicule pour enregistrer l'intervention"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Sélecteur de véhicule - affiché si aucun véhicule n'est sélectionné ou pour changer */}
            {!selectedVehicle && (
              <div className="space-y-2 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <Label htmlFor="select-vehicle">Véhicule *</Label>
                <Select
                  value={selectedVehicle?.id || ""}
                  onValueChange={(value) => {
                    const vehicle = vehicles.find(v => v.id === value);
                    if (vehicle) {
                      setSelectedVehicle(vehicle);
                    }
                  }}
                >
                  <SelectTrigger className="shadow-3d-strong">
                    <SelectValue placeholder="Sélectionnez un véhicule..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {selectedVehicle 
                    ? `Véhicule sélectionné : ${selectedVehicle.immatriculation}`
                    : "Veuillez sélectionner un véhicule pour continuer"}
                </p>
              </div>
            )}
            
            {/* Afficher le véhicule sélectionné si disponible */}
            {selectedVehicle && (
              <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-400">
                    Véhicule sélectionné : {selectedVehicle.immatriculation}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatTitleCase(selectedVehicle.marque)} {formatTitleCase(selectedVehicle.modele)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedVehicle(null)}
                  className="text-xs"
                >
                  Changer
                </Button>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={newIntervention.date || ""}
                  onChange={(e) => setNewIntervention({ ...newIntervention, date: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cout">Coût (€) *</Label>
                <Input
                  id="cout"
                  type="number"
                  placeholder="450"
                  value={newIntervention.cout || ""}
                  onChange={(e) => setNewIntervention({ ...newIntervention, cout: parseFloat(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="kilometrage">Kilométrage *</Label>
                <Input
                  id="kilometrage"
                  type="text"
                  placeholder="45000"
                  value={newIntervention.kilometrage ? newIntervention.kilometrage.toLocaleString('fr-FR').replace(/\s/g, ' ') : ""}
                  onChange={(e) => {
                    // Enlever tous les espaces et caractères non numériques
                    const numericValue = e.target.value.replace(/\s/g, '').replace(/[^\d]/g, '');
                    if (numericValue === '') {
                      setNewIntervention({ ...newIntervention, kilometrage: undefined });
                    } else {
                      const num = Number(numericValue);
                      setNewIntervention({ ...newIntervention, kilometrage: num });
                    }
                  }}
                  onBlur={(e) => {
                    // Formater avec espaces lors de la perte de focus
                    if (newIntervention.kilometrage) {
                      e.target.value = newIntervention.kilometrage.toLocaleString('fr-FR');
                    }
                  }}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="lieu">Lieu *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const locationName = prompt("Nom du lieu récurrent à ajouter :");
                      if (locationName && locationName.trim()) {
                        const locationUpper = locationName.trim().toUpperCase();
                        await saveRecurringLocation(locationUpper);
                        // Optionnellement, remplir le champ avec ce nouveau lieu
                        setNewIntervention({ ...newIntervention, lieu: locationUpper });
                      }
                    }}
                    className="h-7 text-xs"
                  >
                    <PlusIcon className="mr-1 h-3 w-3" />
                    Ajouter
                  </Button>
                </div>
                <div className="relative">
                  <Popover open={locationInputOpen} onOpenChange={setLocationInputOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={locationInputOpen}
                        className="w-full justify-between shadow-3d-strong h-10"
                        onClick={() => setLocationInputOpen(true)}
                      >
                        <span className={newIntervention.lieu ? "" : "text-muted-foreground"}>
                          {newIntervention.lieu || "Sélectionner ou saisir un lieu..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Rechercher ou saisir un lieu..."
                          value={locationSearchQuery}
                          onValueChange={(value) => {
                            setLocationSearchQuery(value.toUpperCase());
                            // Mettre à jour le champ si on tape
                            if (value.trim()) {
                              setNewIntervention({ ...newIntervention, lieu: value.toUpperCase() });
                            }
                          }}
                          className="uppercase"
                        />
                        <CommandList>
                          {recurringLocations.length > 0 ? (
                            <CommandGroup heading="Lieux récurrents">
                              {recurringLocations
                                .filter((location) =>
                                  !locationSearchQuery ||
                                    location.toUpperCase().includes(locationSearchQuery.toUpperCase())
                                )
                                .map((location) => (
                                  <CommandItem
                                    key={location}
                                    value={location}
                                    onSelect={() => {
                                      setNewIntervention({ ...newIntervention, lieu: location.toUpperCase() });
                                      setLocationInputOpen(false);
                                      setLocationSearchQuery("");
                                    }}
                                  >
                                    <Check
                                      className={`mr-2 h-4 w-4 ${
                                        newIntervention.lieu?.toUpperCase() === location.toUpperCase() ? "opacity-100" : "opacity-0"
                                      }`}
                                    />
                                    {location}
                                  </CommandItem>
                                ))}
                            </CommandGroup>
                          ) : (
                            <CommandEmpty>
                              <span className="text-sm text-muted-foreground">
                                Aucun lieu récurrent. Utilisez le bouton "Ajouter" pour en créer un.
                              </span>
                            </CommandEmpty>
                          )}
                          {locationSearchQuery && locationSearchQuery.trim().length > 0 && (
                            <CommandGroup>
                              <CommandItem
                                onSelect={() => {
                                  const locationUpper = locationSearchQuery.toUpperCase().trim();
                                  setNewIntervention({ ...newIntervention, lieu: locationUpper });
                                  setLocationInputOpen(false);
                                  setLocationSearchQuery("");
                                }}
                              >
                                <MapPin className="mr-2 h-4 w-4" />
                                Utiliser "{locationSearchQuery.toUpperCase()}"
                              </CommandItem>
                              {!recurringLocations.some(
                                (loc) => loc.toUpperCase() === locationSearchQuery.toUpperCase()
                              ) && (
                                <CommandItem
                                  onSelect={async () => {
                                    const locationUpper = locationSearchQuery.toUpperCase().trim();
                                    await saveRecurringLocation(locationUpper);
                                    setNewIntervention({ ...newIntervention, lieu: locationUpper });
                                    setLocationInputOpen(false);
                                    setLocationSearchQuery("");
                                  }}
                                  className="text-primary font-medium"
                                >
                                  <PlusIcon className="mr-2 h-4 w-4" />
                                  Enregistrer "{locationSearchQuery.toUpperCase()}" comme lieu récurrent
                                </CommandItem>
                              )}
                            </CommandGroup>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="type">Type d'intervention *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const typeName = prompt("Nom du type d'intervention récurrent à ajouter :");
                    if (typeName && typeName.trim()) {
                      const typeUpper = typeName.trim().toUpperCase();
                      await saveRecurringInterventionType(typeUpper);
                      // Optionnellement, remplir le champ avec ce nouveau type
                      setNewIntervention({ ...newIntervention, type: typeUpper });
                    }
                  }}
                  className="h-7 text-xs"
                >
                  <PlusIcon className="mr-1 h-3 w-3" />
                  Ajouter
                </Button>
              </div>
              <div className="relative">
                <Popover open={typeInputOpen} onOpenChange={setTypeInputOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={typeInputOpen}
                      className="w-full justify-between shadow-3d-strong h-10 uppercase"
                      onClick={() => setTypeInputOpen(true)}
                    >
                      <span className={newIntervention.type ? "" : "text-muted-foreground"}>
                        {newIntervention.type || "Sélectionner ou saisir un type..."}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Rechercher ou saisir un type..."
                        value={typeSearchQuery}
                        onValueChange={(value) => {
                          const valueUpper = value.toUpperCase();
                          setTypeSearchQuery(valueUpper);
                          // Mettre à jour le champ si on tape
                          if (value.trim()) {
                            setNewIntervention({ ...newIntervention, type: valueUpper });
                          }
                        }}
                        className="uppercase"
                      />
                      <CommandList>
                        {recurringInterventionTypes.length > 0 ? (
                          <CommandGroup heading="Types récurrents">
                            {recurringInterventionTypes
                              .filter((type) =>
                                !typeSearchQuery ||
                                  type.toUpperCase().includes(typeSearchQuery.toUpperCase())
                              )
                              .map((type) => (
                                <CommandItem
                                  key={type}
                                  value={type}
                                  onSelect={() => {
                                    setNewIntervention({ ...newIntervention, type: type.toUpperCase() });
                                    setTypeInputOpen(false);
                                    setTypeSearchQuery("");
                                  }}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${
                                        newIntervention.type?.toUpperCase() === type.toUpperCase() ? "opacity-100" : "opacity-0"
                                      }`}
                                  />
                                  {type}
                                </CommandItem>
                              ))}
                          </CommandGroup>
                        ) : (
                          <CommandEmpty>
                            <span className="text-sm text-muted-foreground">
                              Aucun type récurrent. Utilisez le bouton "Ajouter" pour en créer un.
                            </span>
                          </CommandEmpty>
                        )}
                        {typeSearchQuery && typeSearchQuery.trim().length > 0 && (
                          <CommandGroup>
                            <CommandItem
                              onSelect={() => {
                                const typeUpper = typeSearchQuery.toUpperCase().trim();
                                setNewIntervention({ ...newIntervention, type: typeUpper });
                                setTypeInputOpen(false);
                                setTypeSearchQuery("");
                              }}
                            >
                              <Wrench className="mr-2 h-4 w-4" />
                              Utiliser "{typeSearchQuery.toUpperCase()}"
                            </CommandItem>
                            {!recurringInterventionTypes.some(
                              (t) => t.toUpperCase() === typeSearchQuery.toUpperCase()
                            ) && (
                              <CommandItem
                                onSelect={async () => {
                                  const typeUpper = typeSearchQuery.toUpperCase().trim();
                                  await saveRecurringInterventionType(typeUpper);
                                  setNewIntervention({ ...newIntervention, type: typeUpper });
                                  setTypeInputOpen(false);
                                  setTypeSearchQuery("");
                                }}
                                className="text-primary font-medium"
                              >
                                <PlusIcon className="mr-2 h-4 w-4" />
                                Enregistrer "{typeSearchQuery.toUpperCase()}" comme type récurrent
                              </CommandItem>
                            )}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Détails de l'intervention..."
                value={newIntervention.description || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  // Mettre la première lettre en majuscule
                  const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                  setNewIntervention({ ...newIntervention, description: capitalized });
                }}
                className="shadow-3d-strong min-h-[100px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="remarques">Ce qui a été remarqué</Label>
              <Textarea
                id="remarques"
                placeholder="Observations, problèmes détectés, remarques..."
                value={newIntervention.remarques || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  // Mettre la première lettre en majuscule
                  const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                  setNewIntervention({ ...newIntervention, remarques: capitalized });
                }}
                className="shadow-3d-strong min-h-[100px]"
              />
            </div>

            {/* Factures Upload */}
            <div className="space-y-2">
              <Label>Factures</Label>
              <div className="border-2 border-dashed rounded-xl p-6 text-center hover:border-primary transition-colors cursor-pointer shadow-3d-strong glass-morphism">
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  multiple
                  onChange={handleFactureUpload}
                  className="hidden"
                  id="facture-upload"
                />
                <label htmlFor="facture-upload" className="cursor-pointer">
                  <Upload className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Cliquez pour ajouter des factures
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PDF, images - Plusieurs fichiers possibles
                  </p>
                </label>
              </div>

              {/* Liste des factures uploadées */}
              {uploadedFactures.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">Factures ajoutées :</p>
                  {uploadedFactures.map((facture) => (
                    <div
                      key={facture.id}
                      className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        <span className="text-sm">{facture.nom}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFacture(facture.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowAddIntervention(false);
              setUploadedFactures([]);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleAddIntervention}
              disabled={
                !newIntervention.date ||
                !newIntervention.lieu ||
                !newIntervention.type ||
                !newIntervention.cout ||
                !newIntervention.kilometrage
              }
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Intervention Dialog */}
      <Dialog open={showEditIntervention} onOpenChange={(open) => {
        setShowEditIntervention(open);
        if (!open) {
          setEditingIntervention(null);
          setUploadedFactures([]);
          setEditLocationInputOpen(false);
          setEditLocationSearchQuery("");
          setEditTypeInputOpen(false);
          setEditTypeSearchQuery("");
        }
      }}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Modifier l'intervention</DialogTitle>
            <DialogDescription>
              Modifiez les détails de l'intervention ou ajoutez des factures
            </DialogDescription>
          </DialogHeader>
          
          {editingIntervention && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-date">Date</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={editingIntervention.date || ""}
                    onChange={(e) => setEditingIntervention({ ...editingIntervention, date: e.target.value })}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-cout">Coût (€)</Label>
                  <Input
                    id="edit-cout"
                    type="number"
                    value={editingIntervention.cout || ""}
                    onChange={(e) => setEditingIntervention({ ...editingIntervention, cout: parseFloat(e.target.value) })}
                    className="shadow-3d-strong"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-kilometrage">Kilométrage</Label>
                  <Input
                    id="edit-kilometrage"
                    type="number"
                    value={editingIntervention.kilometrage !== undefined && editingIntervention.kilometrage !== null ? editingIntervention.kilometrage : ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingIntervention({ 
                        ...editingIntervention, 
                        kilometrage: val ? parseInt(val) : undefined 
                      });
                    }}
                    className="shadow-3d-strong"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="edit-lieu">Lieu</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const loc = prompt("Nom du lieu récurrent à ajouter :");
                        if (loc && loc.trim()) {
                          const locUpper = loc.trim().toUpperCase();
                          await saveRecurringLocation(locUpper);
                          setEditingIntervention({ ...editingIntervention, lieu: locUpper });
                        }
                      }}
                      className="h-7 text-xs"
                    >
                      <PlusIcon className="mr-1 h-3 w-3" />
                      Ajouter
                    </Button>
                  </div>
                  <Popover open={editLocationInputOpen} onOpenChange={setEditLocationInputOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={editLocationInputOpen}
                        className="w-full justify-between shadow-3d-strong h-10 uppercase"
                        onClick={() => setEditLocationInputOpen(true)}
                      >
                        <span className={editingIntervention.lieu ? "" : "text-muted-foreground"}>
                          {editingIntervention.lieu || "Sélectionner ou saisir un lieu..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Rechercher ou saisir un lieu..."
                          value={editLocationSearchQuery}
                          onValueChange={(value) => {
                            const valueUpper = value.toUpperCase();
                            setEditLocationSearchQuery(valueUpper);
                            if (value.trim()) {
                              setEditingIntervention({ ...editingIntervention, lieu: valueUpper });
                            }
                          }}
                          className="uppercase"
                        />
                        <CommandList>
                          {recurringLocations.length > 0 ? (
                            <CommandGroup heading="Lieux récurrents">
                              {recurringLocations
                                .filter((loc) =>
                                  !editLocationSearchQuery ||
                                  loc.toUpperCase().includes(editLocationSearchQuery.toUpperCase())
                                )
                                .map((location) => (
                                  <CommandItem
                                    key={location}
                                    value={location}
                                    onSelect={() => {
                                      setEditingIntervention({ ...editingIntervention, lieu: location.toUpperCase() });
                                      setEditLocationInputOpen(false);
                                      setEditLocationSearchQuery("");
                                    }}
                                  >
                                    <Check
                                      className={`mr-2 h-4 w-4 ${
                                        editingIntervention.lieu?.toUpperCase() === location.toUpperCase() ? "opacity-100" : "opacity-0"
                                      }`}
                                    />
                                    {location}
                                  </CommandItem>
                                ))}
                            </CommandGroup>
                          ) : (
                            <CommandEmpty>
                              <span className="text-sm text-muted-foreground">
                                Aucun lieu récurrent. Utilisez le bouton "Ajouter" pour en créer un.
                              </span>
                            </CommandEmpty>
                          )}
                          {editLocationSearchQuery && editLocationSearchQuery.trim().length > 0 && (
                            <CommandGroup>
                              <CommandItem
                                onSelect={() => {
                                  const locationUpper = editLocationSearchQuery.toUpperCase().trim();
                                  setEditingIntervention({ ...editingIntervention, lieu: locationUpper });
                                  setEditLocationInputOpen(false);
                                  setEditLocationSearchQuery("");
                                }}
                              >
                                <MapPin className="mr-2 h-4 w-4" />
                                Utiliser "{editLocationSearchQuery.toUpperCase()}"
                              </CommandItem>
                              {!recurringLocations.some(
                                (loc) => loc.toUpperCase() === editLocationSearchQuery.toUpperCase()
                              ) && (
                                <CommandItem
                                  onSelect={async () => {
                                    const locationUpper = editLocationSearchQuery.toUpperCase().trim();
                                    await saveRecurringLocation(locationUpper);
                                    setEditingIntervention({ ...editingIntervention, lieu: locationUpper });
                                    setEditLocationInputOpen(false);
                                    setEditLocationSearchQuery("");
                                  }}
                                  className="text-primary font-medium"
                                >
                                  <PlusIcon className="mr-2 h-4 w-4" />
                                  Enregistrer "{editLocationSearchQuery.toUpperCase()}" comme lieu récurrent
                                </CommandItem>
                              )}
                            </CommandGroup>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-type">Type d'intervention</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      const typeName = prompt("Nom du type d'intervention récurrent à ajouter :");
                      if (typeName && typeName.trim()) {
                        const typeUpper = typeName.trim().toUpperCase();
                        await saveRecurringInterventionType(typeUpper);
                        setEditingIntervention({ ...editingIntervention, type: typeUpper });
                      }
                    }}
                    className="h-7 text-xs"
                  >
                    <PlusIcon className="mr-1 h-3 w-3" />
                    Ajouter
                  </Button>
                </div>
                <Popover open={editTypeInputOpen} onOpenChange={setEditTypeInputOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={editTypeInputOpen}
                      className="w-full justify-between shadow-3d-strong h-10 uppercase"
                      onClick={() => setEditTypeInputOpen(true)}
                    >
                      <span className={editingIntervention.type ? "" : "text-muted-foreground"}>
                        {editingIntervention.type || "Sélectionner ou saisir un type..."}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Rechercher ou saisir un type..."
                        value={editTypeSearchQuery}
                        onValueChange={(value) => {
                          const valueUpper = value.toUpperCase();
                          setEditTypeSearchQuery(valueUpper);
                          if (value.trim()) {
                            setEditingIntervention({ ...editingIntervention, type: valueUpper });
                          }
                        }}
                        className="uppercase"
                      />
                      <CommandList>
                        {recurringInterventionTypes.length > 0 ? (
                          <CommandGroup heading="Types récurrents">
                            {recurringInterventionTypes
                              .filter((type) =>
                                !editTypeSearchQuery ||
                                type.toUpperCase().includes(editTypeSearchQuery.toUpperCase())
                              )
                              .map((type) => (
                                <CommandItem
                                  key={type}
                                  value={type}
                                  onSelect={() => {
                                    setEditingIntervention({ ...editingIntervention, type: type.toUpperCase() });
                                    setEditTypeInputOpen(false);
                                    setEditTypeSearchQuery("");
                                  }}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${
                                      editingIntervention.type?.toUpperCase() === type.toUpperCase() ? "opacity-100" : "opacity-0"
                                    }`}
                                  />
                                  {type}
                                </CommandItem>
                              ))}
                          </CommandGroup>
                        ) : (
                          <CommandEmpty>
                            <span className="text-sm text-muted-foreground">
                              Aucun type récurrent. Utilisez le bouton "Ajouter" pour en créer un.
                            </span>
                          </CommandEmpty>
                        )}
                        {editTypeSearchQuery && editTypeSearchQuery.trim().length > 0 && (
                          <CommandGroup>
                            <CommandItem
                              onSelect={() => {
                                const typeUpper = editTypeSearchQuery.toUpperCase().trim();
                                setEditingIntervention({ ...editingIntervention, type: typeUpper });
                                setEditTypeInputOpen(false);
                                setEditTypeSearchQuery("");
                              }}
                            >
                              <Wrench className="mr-2 h-4 w-4" />
                              Utiliser "{editTypeSearchQuery.toUpperCase()}"
                            </CommandItem>
                            {!recurringInterventionTypes.some(
                              (t) => t.toUpperCase() === editTypeSearchQuery.toUpperCase()
                            ) && (
                              <CommandItem
                                onSelect={async () => {
                                  const typeUpper = editTypeSearchQuery.toUpperCase().trim();
                                  await saveRecurringInterventionType(typeUpper);
                                  setEditingIntervention({ ...editingIntervention, type: typeUpper });
                                  setEditTypeInputOpen(false);
                                  setEditTypeSearchQuery("");
                                }}
                                className="text-primary font-medium"
                              >
                                <PlusIcon className="mr-2 h-4 w-4" />
                                Enregistrer "{editTypeSearchQuery.toUpperCase()}" comme type récurrent
                              </CommandItem>
                            )}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editingIntervention.description || ""}
                  onChange={(e) => setEditingIntervention({ ...editingIntervention, description: e.target.value })}
                  className="shadow-3d-strong min-h-[80px]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-remarques">Ce qui a été remarqué</Label>
                <Textarea
                  id="edit-remarques"
                  value={editingIntervention.remarques || ""}
                  onChange={(e) => setEditingIntervention({ ...editingIntervention, remarques: e.target.value })}
                  className="shadow-3d-strong min-h-[80px]"
                />
              </div>

              {/* Factures existantes + Ajout */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Factures associées</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('edit-facture-input')?.click()}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Ajouter une facture
                  </Button>
                </div>
                <input
                  id="edit-facture-input"
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    const newFactures: Facture[] = [];
                    
                    for (const file of files) {
                      const reader = new FileReader();
                      const result = await new Promise<string>((resolve) => {
                        reader.onload = () => resolve(reader.result as string);
                        reader.readAsDataURL(file);
                      });
                      
                      newFactures.push({
                        id: crypto.randomUUID(),
                        nom: file.name,
                        fichier: result,
                        type: file.type.includes('pdf') ? 'pdf' : 'image',
                      });
                    }
                    
                    setUploadedFactures([...uploadedFactures, ...newFactures]);
                    setEditingIntervention({
                      ...editingIntervention,
                      factures: [...uploadedFactures, ...newFactures]
                    });
                  }}
                />
                
                {uploadedFactures.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 bg-secondary/20 rounded-lg">
                    {uploadedFactures.map((facture) => (
                      <Badge
                        key={facture.id}
                        variant="outline"
                        className="pl-2 pr-1 gap-1"
                      >
                        <FileText className="h-3 w-3" />
                        {facture.nom}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 p-0 hover:bg-destructive/20"
                          onClick={() => {
                            const updated = uploadedFactures.filter(f => f.id !== facture.id);
                            setUploadedFactures(updated);
                            setEditingIntervention({
                              ...editingIntervention,
                              factures: updated
                            });
                          }}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowEditIntervention(false);
              setEditingIntervention(null);
              setUploadedFactures([]);
            }}>
              Annuler
            </Button>
            <Button
              onClick={async () => {
                if (!editingIntervention?.id) return;
                
                try {
                  // 1. Upload les nouvelles factures vers Google Drive AVANT de sauvegarder (pour avoir les noms dans l'historique)
                    const newFactures = uploadedFactures.filter((f: { fichier?: string }) => f.fichier && (f.fichier.startsWith('data:') || f.fichier.startsWith('blob:')));
                    const existingFactures = uploadedFactures.filter((f: { fichier?: string }) => !f.fichier || (!f.fichier.startsWith('data:') && !f.fichier.startsWith('blob:')));
                  const facturesToSave: Array<{ nom?: string; name?: string; url?: string }> = existingFactures.map((f: { nom?: string; name?: string; url?: string }) => ({ nom: f.nom || f.name, name: f.nom || f.name, url: f.url }));
                  
                  if (newFactures.length > 0 && selectedVehicle) {
                    const { data: { session } } = await supabase.auth.getSession();
                    const { data: orgMembersData } = await supabase
                      .from("organization_members")
                      .select("organization_id, organizations(name)")
                      .eq("user_id", session?.user?.id)
                      .limit(1);
                    const orgData = Array.isArray(orgMembersData) && orgMembersData[0] ? orgMembersData[0] : null;

                    const orgName = (orgData?.organizations as { name?: string })?.name ?? "Organisation";
                    let savedCount = 0;
                    
                    const fmtDate = (s: string) => {
                      const d = new Date(s || Date.now());
                      return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
                    };
                    const safeGarage = (editingIntervention.lieu ?? '').replace(/[/\\:*?"<>|]/g, '_').trim();
                    const baseName = safeGarage ? `${fmtDate(editingIntervention.date ?? '')} - Facture ${safeGarage}` : `${fmtDate(editingIntervention.date ?? '')} - Facture`;
                    for (let fi = 0; fi < newFactures.length; fi++) {
                      const facture = newFactures[fi];
                      const ext = facture.nom?.toLowerCase().endsWith('.pdf') ? 'pdf' : (facture.type === 'pdf' ? 'pdf' : 'png');
                      const fileName = newFactures.length === 1 ? `${baseName}.${ext}` : `${baseName}_${fi + 1}.${ext}`;
                      try {
                        let fileDataToSend = facture.fichier;
                        if (facture.fichier?.startsWith('blob:')) {
                          const blobRes = await fetch(facture.fichier);
                          const blob = await blobRes.blob();
                          fileDataToSend = await new Promise<string>((res, rej) => {
                            const r = new FileReader();
                            r.onload = () => res(r.result as string);
                            r.onerror = rej;
                            r.readAsDataURL(blob);
                          });
                        }
                        const mimeType = facture.type === 'pdf' ? 'application/pdf' : 'image/png';
                        let result: { fileId: string; webViewLink: string } | null = null;
                        const supabaseTokenEdit = session?.access_token;
                        if (supabaseTokenEdit) {
                          const userDriveRes = await fetch(
                            `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/upload-facture-user`,
                            {
                              method: 'POST',
                              headers: { Authorization: `Bearer ${supabaseTokenEdit}`, apikey: publicAnonKey, 'Content-Type': 'application/json' },
                              body: JSON.stringify({ organizationName: orgName, immatriculation: selectedVehicle.immatriculation, fileName, fileData: fileDataToSend, mimeType }),
                            }
                          );
                          if (userDriveRes.ok) result = await userDriveRes.json();
                          else {
                            const errBody = await userDriveRes.json().catch(() => ({})) as { error?: string };
                            const msg = errBody?.error ?? "Session ou token Drive invalide.";
                            const isQuota = userDriveRes.status === 403 || /storageQuotaExceeded|service account|storage quota/i.test(msg);
                            const hint = isQuota
                              ? "Connectez Google Drive dans Mon compte (une fois). Si l’erreur continue, mettez à jour la fonction vehicle-history-sheet dans le Dashboard Supabase avec la dernière version du code."
                              : `Allez dans Mon compte → Connecter Google Drive, puis réessayez. (${msg})`;
                            toast.error(`Facture non envoyée. ${hint}`, { duration: 12000 });
                            const fallback = await uploadFactureToSupabaseStorage(fileDataToSend, mimeType, fileName, orgData?.organization_id ?? "", editingIntervention.id, session?.user?.id);
                            if (fallback) {
                              result = fallback;
                              toast.info("Facture enregistrée (Supabase = 1 Go). Connectez Google Drive dans Mon compte pour plus d'espace.", { duration: 6000 });
                            } else {
                              const errBody = await userDriveRes.json().catch(() => ({})) as { error?: string };
                              toast.error("Facture non envoyée. " + (errBody?.error ?? "Connectez Google Drive dans Mon compte."), { duration: 8000 });
                            }
                          }
                        } else {
                          const fallback = await uploadFactureToSupabaseStorage(fileDataToSend, mimeType, fileName, orgData?.organization_id ?? "", editingIntervention.id, session?.user?.id);
                          if (fallback) {
                            result = fallback;
                            toast.info("Facture enregistrée (Supabase = 1 Go). Connectez Google Drive dans Mon compte pour plus d'espace.", { duration: 6000 });
                          } else {
                            toast.error("Connectez Google Drive dans Mon compte (Supabase = 1 Go seulement).", { duration: 8000 });
                          }
                        }
                        if (result) {
                          facturesToSave.push({ nom: fileName, url: result.webViewLink });
                          const orgId = orgData?.organization_id ?? (selectedVehicle as { organization_id?: string })?.organization_id;
                          if (orgId) {
                            await supabase.from("documents").insert({
                              name: fileName,
                              category: "Interventions",
                              type: mimeType,
                              size: "0",
                              file_key: result.fileId,
                              signed_url: result.webViewLink,
                              organization_id: orgId,
                              uploaded_by: session?.user?.id,
                              entity_type: "intervention",
                              entity_id: editingIntervention.id,
                            }).catch(() => {});
                          }
                          savedCount++;
                        } else {
                          facturesToSave.push({ nom: fileName });
                          toast.error(`Impossible d'enregistrer "${fileName}". Créez le bucket "documents" dans Supabase → Storage.`);
                        }
                      } catch (err) {
                        facturesToSave.push({ nom: fileName });
                        toast.error(`Facture "${fileName}" : ${err instanceof Error ? err.message : "Erreur"}`, { duration: 5000 });
                      }
                    }
                    
                    if (savedCount > 0) {
                      toast.success(
                        `${savedCount} facture(s) enregistrée(s). Cliquez sur le nom dans l'intervention pour l'ouvrir.`,
                        { duration: 6000 }
                      );
                    }
                  }
                  
                  // 2. Mettre à jour l'intervention (avec noms des factures pour l'historique)
                  await updateIntervention(editingIntervention.id, {
                    date: editingIntervention.date,
                    lieu: editingIntervention.lieu,
                    type: editingIntervention.type,
                    description: editingIntervention.description,
                    remarques: editingIntervention.remarques,
                    cout: editingIntervention.cout,
                    kilometrage: editingIntervention.kilometrage,
                    factures: facturesToSave.length > 0 ? facturesToSave : uploadedFactures,
                    vehicle_immatriculation: selectedVehicle?.immatriculation ?? undefined,
                    vehicle_vin: selectedVehicle?.vin ?? undefined,
                  });
                  
                  // 3. Mise à jour véhicule (km, derniere_vidange, etc.)
                  const km = editingIntervention.kilometrage ? Number(editingIntervention.kilometrage) : null;
                  const typeLower = (editingIntervention.type ?? "").toLowerCase();
                  if (km != null && km > 0 && selectedVehicle) {
                    const vehicleUpdates: Record<string, unknown> = {};
                    const rawKmEdit = selectedVehicle.kmActuel ?? selectedVehicle.km ?? 0;
                    const currentKmNumEdit = typeof rawKmEdit === "string" ? parseInt(String(rawKmEdit).replace(/\D/g, ""), 10) || 0 : Number(rawKmEdit) || 0;
                    if (km > currentKmNumEdit) {
                      vehicleUpdates.km_actuel = km;
                      vehicleUpdates.date_releve_km = new Date().toISOString().split("T")[0];
                    }
                    if (/\bvidange\b/.test(typeLower)) vehicleUpdates.derniere_vidange_km = km;
                    if (/\b(revision|révision)\b/.test(typeLower)) vehicleUpdates.derniere_revision_km = km;
                    if (/\bdistribution\b/.test(typeLower)) vehicleUpdates.derniere_distribution_km = km;
                    if (/\bcourroie\b/.test(typeLower)) vehicleUpdates.derniere_courroie_km = km;
                    if (Object.keys(vehicleUpdates).length > 0) {
                      await updateVehicle(selectedVehicle.id, vehicleUpdates).catch(() => {});
                      const merged = { ...vehicleUpdates } as Record<string, unknown>;
                      if (vehicleUpdates.km_actuel != null) merged.kmActuel = vehicleUpdates.km_actuel;
                      setSelectedVehicle((prev) => prev ? { ...prev, ...merged } : null);
                    }
                  }
                  
                  // 4. Rafraîchir les interventions pour afficher immédiatement les changements
                  if (refreshInterventions) {
                    await refreshInterventions();
                  }
                  
                  setShowEditIntervention(false);
                  setEditingIntervention(null);
                  setUploadedFactures([]);
                  toast.success("Intervention modifiée avec succès");
                } catch (error) {
                  console.error("Erreur modification:", error);
                  toast.error("Erreur lors de la modification");
                }
              }}
              disabled={!editingIntervention?.date || !editingIntervention?.type}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Enregistrer les modifications
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vehicle Details Dialog */}
      <AnimatePresence>
        {selectedVehicle && !showEditVehicle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedVehicle(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            >
              <Card3D intensity="high">
                <Card className="shadow-3d-strong glass-morphism border-2 overflow-hidden">
                  {/* Photo Header */}
                  <div className="relative h-64 overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600">
                    {selectedVehicle.photo ? (
                      <img
                        src={selectedVehicle.photo}
                        alt={`${formatTitleCase(selectedVehicle.marque)} ${formatTitleCase(selectedVehicle.modele)}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Car className="h-32 w-32 text-white opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-6 left-6 text-white">
                      <Badge className="mb-2 bg-white/20 backdrop-blur-sm border-0">
                        {selectedVehicle.immatriculation}
                      </Badge>
                      <h2 className="text-3xl mb-1">
                        {formatTitleCase(selectedVehicle.marque)} {formatTitleCase(selectedVehicle.modele)}
                      </h2>
                      <p className="text-white/90">{formatTitleCase(selectedVehicle.type)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedVehicle(null)}
                      className="absolute top-4 right-4 text-white hover:bg-white/20"
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>

                  {/* Content */}
                  <div className="p-6 space-y-6">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={getStatusColor(selectedVehicle.statut)}>
                        {selectedVehicle.statut}
                      </Badge>
                      {selectedVehicle.isTaxi && (
                        <Badge className="bg-yellow-500 text-white">
                          🚕 Taxi
                        </Badge>
                      )}
                      {selectedVehicle.isTpmr && (
                        <Badge className="bg-blue-500 text-white">
                          ♿ TPMR
                        </Badge>
                      )}
                    </div>

                    {/* Statistiques financières */}
                    <div className="grid grid-cols-3 gap-4">
                      <Card key="stat-total" className="p-4 bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="h-4 w-4 text-blue-600" />
                          <p className="text-xs text-muted-foreground">Dépenses totales</p>
                        </div>
                        <p className="text-2xl">{formatMontant(getTotalDepenses(selectedVehicle))} €</p>
                      </Card>
                      <Card key="stat-month" className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20">
                        <div className="flex items-center gap-2 mb-2">
                          <Euro className="h-4 w-4 text-green-600" />
                          <p className="text-xs text-muted-foreground">Ce mois</p>
                        </div>
                        <p className="text-2xl">{formatMontant(getDepensesThisMonth(selectedVehicle))} €</p>
                      </Card>
                      <Card key="stat-interventions" className="p-4 bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20">
                        <div className="flex items-center gap-2 mb-2">
                          <History className="h-4 w-4 text-purple-600" />
                          <p className="text-xs text-muted-foreground">Interventions</p>
                        </div>
                        <p className="text-2xl">{getVehicleInterventions(selectedVehicle).length}</p>
                      </Card>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div key="chauffeur" className="p-4 rounded-lg bg-secondary/50 space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <User className="h-4 w-4" />
                          <span className="text-xs">Chauffeur assigné</span>
                        </div>
                        {(() => {
                          const assignedDriver = getAssignedDriver(selectedVehicle.immatriculation);
                          if (assignedDriver) {
                            return (
                              <div className="space-y-1.5">
                                <p className="font-medium text-base">
                                  {formatTitleCase(assignedDriver.prenom)} {formatNomFamille(assignedDriver.nom)}
                                </p>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  <span>{assignedDriver.tel}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <Mail className="h-3 w-3" />
                                  <span>{assignedDriver.email}</span>
                                </div>
                                <Badge variant={
                                  assignedDriver.statut === "Disponible" ? "default" :
                                  assignedDriver.statut === "En route" ? "secondary" :
                                  assignedDriver.statut === "En congé" ? "outline" : "destructive"
                                } className="text-xs mt-1">
                                  {assignedDriver.statut}
                                </Badge>
                              </div>
                            );
                          } else {
                            return <p className="font-medium text-muted-foreground">Non assigné</p>;
                          }
                        })()}
                      </div>
                      <div key="kilometrage" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Gauge className="h-4 w-4" />
                          <span className="text-xs">Kilométrage</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{formatKilometrage(selectedVehicle.kmActuel || selectedVehicle.km)} km</p>
                          {getRevisionAlertLevel(selectedVehicle) === "danger" && (
                            <StatusBadge level="danger" label="ALERTE RÉVISION" size="sm" pulse />
                          )}
                          {getRevisionAlertLevel(selectedVehicle) === "warning" && (
                            <StatusBadge level="warning" label="Révision proche" size="sm" />
                          )}
                        </div>
                      </div>
                      <div key="annee" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span className="text-xs">Année de mise en circulation</span>
                        </div>
                        <p className="font-medium">{selectedVehicle.annee_mise_circulation || "Non renseigné"}</p>
                      </div>
                      <div key="controle-technique" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Wrench className="h-4 w-4" />
                          <span className="text-xs">Contrôle technique</span>
                        </div>
                        <p className="font-medium">{selectedVehicle.controle_technique ? formatDateFr(selectedVehicle.controle_technique) : "Non renseigné"}</p>
                      </div>
                      <div key="vin" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Hash className="h-4 w-4" />
                          <span className="text-xs">VIN (numéro de châssis)</span>
                        </div>
                        <p className="font-medium font-mono text-sm">{selectedVehicle.vin?.trim() || "Non renseigné"}</p>
                        {selectedVehicle.vin?.trim() && selectedVehicle.vin.length === 17 && (
                          <a
                            href="https://www.rappels-conso.gouv.fr/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline"
                          >
                            Vérifier les rappels (intervention gratuite)
                          </a>
                        )}
                      </div>
                      {selectedVehicle.isTaxi && selectedVehicle.date_vp && (
                        <div key="date-vp" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span className="text-xs">Date VP (Taxi)</span>
                          </div>
                          <p className="font-medium">{selectedVehicle.date_vp}</p>
                        </div>
                      )}
                      {selectedVehicle.isTpmr && (
                        <div key="nombre-places" className="p-4 rounded-lg bg-secondary/50 space-y-1">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="text-xs">Nombre de places</span>
                          </div>
                          <p className="font-medium">{selectedVehicle.nombre_places || "Non renseigné"}</p>
                        </div>
                      )}
                    </div>

                    {/* Boutons Historique et Scanner Facture */}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        className="gap-2"
                        onClick={() => setShowMaintenanceHistory(true)}
                      >
                        <History className="h-4 w-4" />
                        Historique des entretiens
                      </Button>
                      <Button
                        variant="outline"
                        className="gap-2 bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20"
                        onClick={() => {
                          setShowScanFactureDialog(true);
                          setScanFactureResult(null);
                          setScanFactureFile(null);
                        }}
                      >
                        <FileScan className="h-4 w-4" />
                        Scanner Facture
                      </Button>
                      <input
                        ref={scanFactureInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        aria-hidden
                        onChange={handleScanFactureFileSelect}
                      />
                    </div>

                    {/* Section: Pneus et Huile moteur */}
                    {(selectedVehicle.frontTireSize || selectedVehicle.rearTireSize || selectedVehicle.engineOilType || selectedVehicle.engineOilCapacity) && (
                      <div className="space-y-4">
                        <h3 className="font-medium flex items-center gap-2">
                          <Wrench className="h-5 w-5" />
                          Informations techniques
                        </h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                          {/* Pneus */}
                          {(selectedVehicle.frontTireSize || selectedVehicle.rearTireSize) && (
                            <div key="pneus-info" className="col-span-2 p-4 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-600/10 border border-blue-500/20">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="p-2 rounded-lg bg-blue-500/20">
                                  <Gauge className="h-4 w-4 text-blue-600" />
                                </div>
                                <span className="font-medium">Pneus</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                {selectedVehicle.frontTireSize && (
                                  <div key="tire-front" className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Avant</p>
                                    <p className="font-mono text-sm">{formatTireDisplay(selectedVehicle.frontTireSize)}</p>
                                  </div>
                                )}
                                {selectedVehicle.rearTireSize && (
                                  <div key="tire-rear" className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Arrière</p>
                                    <p className="font-mono text-sm">{formatTireDisplay(selectedVehicle.rearTireSize)}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Huile moteur */}
                          {(selectedVehicle.engineOilType || selectedVehicle.engineOilCapacity) && (
                            <div key="huile-info" className="col-span-2 p-4 rounded-lg bg-gradient-to-br from-amber-500/10 to-amber-600/10 border border-amber-500/20">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="p-2 rounded-lg bg-amber-500/20">
                                  <Wrench className="h-4 w-4 text-amber-600" />
                                </div>
                                <span className="font-medium">Huile moteur</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                {selectedVehicle.engineOilType && (
                                  <div key="oil-type" className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Type</p>
                                    <p className="font-mono text-sm">{selectedVehicle.engineOilType}</p>
                                  </div>
                                )}
                                {selectedVehicle.engineOilCapacity && (
                                  <div key="oil-capacity" className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Capacité</p>
                                    <p className="font-mono text-sm">{selectedVehicle.engineOilCapacity}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Section: Historique d'inspection (photos) */}
                    <div className="space-y-4">
                      <h3 className="font-medium flex items-center gap-2">
                        <ImageIcon className="h-5 w-5" />
                        Historique d&apos;inspection
                      </h3>
                      <div className="flex flex-wrap items-center gap-3">
                        {organizationIdFromContext && (
                          <InspectionPhotoUpload
                            vehicleId={selectedVehicle.id}
                            organizationId={organizationIdFromContext}
                            userId={undefined}
                            onUploaded={() => setInspectionPhotosVersion((v) => v + 1)}
                          />
                        )}
                      </div>
                      <InspectionPhotoGallery
                        key={inspectionPhotosVersion}
                        vehicleId={selectedVehicle.id}
                        onDeleted={() => setInspectionPhotosVersion((v) => v + 1)}
                      />
                    </div>

                    {/* Section: Crédit */}
                    {selectedVehicle.hasCredit && (
                      <div className="space-y-4">
                        <h3 className="font-medium flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                            <line x1="1" y1="10" x2="23" y2="10"></line>
                          </svg>
                          Crédit en cours
                        </h3>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="col-span-2 p-4 rounded-lg bg-gradient-to-br from-green-500/10 to-green-600/10 border border-green-500/20">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Type de crédit</p>
                                  <p className="font-medium">{selectedVehicle.creditType || "Non spécifié"}</p>
                                </div>
                                {selectedVehicle.creditBank && (
                                  <div className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Banque</p>
                                    <p className="font-medium">{selectedVehicle.creditBank}</p>
                                  </div>
                                )}
                              </div>
                              
                              <div className="space-y-3">
                                {selectedVehicle.creditAmount && (
                                  <div className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Montant initial</p>
                                    <p className="font-semibold text-lg">{selectedVehicle.creditAmount.toLocaleString('fr-FR')} €</p>
                                  </div>
                                )}
                                {selectedVehicle.creditMonthlyPayment && (
                                  <div className="space-y-1">
                                    <p className="text-xs text-muted-foreground">Mensualité</p>
                                    <p className="font-medium">{selectedVehicle.creditMonthlyPayment.toLocaleString('fr-FR')} € /mois</p>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-green-500/20">
                              {selectedVehicle.creditStartDate && (
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Date de début</p>
                                  <p className="font-mono text-sm">{formatDateFr(selectedVehicle.creditStartDate)}</p>
                                </div>
                              )}
                              {selectedVehicle.creditEndDate && (
                                <div className="space-y-1">
                                  <p className="text-xs text-muted-foreground">Date de fin</p>
                                  <p className="font-mono text-sm">{formatDateFr(selectedVehicle.creditEndDate)}</p>
                                </div>
                              )}
                            </div>

                            {/* Solde restant calculé */}
                            {selectedVehicle.creditAmount && selectedVehicle.creditMonthlyPayment && selectedVehicle.creditStartDate && (
                              <div className="mt-4 pt-4 border-t border-green-500/20">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium text-green-600">Solde restant</span>
                                  <span className="text-3xl font-bold text-green-600">
                                    {(() => {
                                      const startDate = new Date(selectedVehicle.creditStartDate);
                                      const today = new Date();
                                      const monthsPassed = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)));
                                      const paidAmount = monthsPassed * selectedVehicle.creditMonthlyPayment;
                                      const remaining = Math.max(0, selectedVehicle.creditAmount - paidAmount);
                                      return remaining.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                    })()}
                                    {' '}€
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                  {(() => {
                                    const startDate = new Date(selectedVehicle.creditStartDate);
                                    const today = new Date();
                                    const monthsPassed = Math.max(0, Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)));
                                    const totalMonths = selectedVehicle.creditEndDate ? Math.floor((new Date(selectedVehicle.creditEndDate).getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)) : 0;
                                    return `${monthsPassed} mensualité(s) payée(s) sur ${totalMonths} total`;
                                  })()}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Historique des assignations de chauffeurs */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <User className="h-5 w-5" />
                          <h3 className="font-medium">Historique des assignations</h3>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="shadow-3d-strong"
                          onClick={() => setShowAssignmentHistory(true)}
                        >
                          <History className="mr-2 h-4 w-4" />
                          Ouvrir
                        </Button>
                      </div>
                    </div>

                    {/* Historique des interventions */}
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <History className="h-5 w-5" />
                          <h3 className="font-medium">Historique des interventions</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="shadow-3d-strong"
                            onClick={handleOpenVehicleHistorySheet}
                            disabled={openingSheetLoading}
                          >
                            <History className="mr-2 h-4 w-4" />
                            {openingSheetLoading ? "Création…" : "Ouvrir"}
                          </Button>
                          <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground underline"
                            onClick={handleOpenHistorySheet}
                            disabled={openingSheetLoading}
                          >
                            Tous les véhicules
                          </button>
                          <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground underline"
                            onClick={() => {
                              setManualSetupGuideImmat(selectedVehicle?.immatriculation ?? null);
                              setShowManualSetupGuide(true);
                            }}
                          >
                            Guide manuel
                          </button>
                          <Button
                            size="sm"
                            className="shadow-3d-strong"
                            onClick={() => setShowAddIntervention(true)}
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Ajouter
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                        {getVehicleInterventions(selectedVehicle)
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map((intervention) => (
                            <motion.div
                              key={intervention.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                            >
                              <Card className="p-4 hover:shadow-3d-strong transition-all group">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-start justify-between mb-2">
                                      <div>
                                        <h4 className="font-medium">{intervention.type}</h4>
                                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                                          <div className="flex items-center gap-1">
                                            <Calendar className="h-3 w-3" />
                                            {formatDateFr(intervention.date)}
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <MapPin className="h-3 w-3" />
                                            {intervention.lieu}
                                          </div>
                                        </div>
                                      </div>
                                      <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                        {intervention.cout.toLocaleString()} €
                                      </Badge>
                                    </div>
                                    {intervention.description && (
                                      <p className="text-sm text-muted-foreground mt-2">
                                        {intervention.description}
                                      </p>
                                    )}
                                    
                                    {/* Factures associées */}
                                    {(() => {
                                      const facturesList = Array.isArray(intervention.factures) ? intervention.factures : [];
                                      if (facturesList.length === 0) return null;
                                      return (
                                      <div className="mt-3 pt-3 border-t space-y-2">
                                        <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                                          <FileText className="h-3 w-3" />
                                          Factures ({facturesList.length})
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                          {facturesList.map((facture, factureIndex) => (
                                            <Badge
                                              key={(facture as { id?: string }).id ?? `facture-${intervention.id}-${factureIndex}`}
                                              variant="outline"
                                              className="cursor-pointer hover:bg-secondary/50 transition-colors"
                                              onClick={() => {
                                                if (facture.url) {
                                                  window.open(facture.url, '_blank');
                                                } else {
                                                  toast.error("URL de la facture non disponible");
                                                }
                                              }}
                                            >
                                              <FileText className="h-3 w-3 mr-1" />
                                              {facture.nom}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                      );
                                    })()}
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                                      onClick={() => {
                                        const dateForInput = intervention.date ? String(intervention.date).split('T')[0] : '';
                                        const km = intervention.kilometrage;
                                        const kmVal = km !== undefined && km !== null ? (typeof km === 'number' ? km : parseInt(String(km), 10) || undefined) : undefined;
                                        setEditingIntervention({
                                          ...intervention,
                                          date: dateForInput || undefined,
                                          kilometrage: kmVal,
                                        });
                                        const facts = intervention.factures;
                                        setUploadedFactures(Array.isArray(facts) ? facts : []);
                                        setShowEditIntervention(true);
                                      }}
                                    >
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                                      onClick={() => handleDeleteIntervention(intervention.id)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </Card>
                            </motion.div>
                          ))}

                        {getVehicleInterventions(selectedVehicle).length === 0 && (
                          <Card className="p-8 text-center bg-secondary/20">
                            <History className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                            <p className="text-muted-foreground mb-3">Aucune intervention enregistrée</p>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setShowAddIntervention(true)}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Ajouter la première intervention
                            </Button>
                          </Card>
                        )}
                      </div>
                    </div>

                    {/* Champs personnalisés */}
                    {selectedVehicle.custom_fields && selectedVehicle.custom_fields.length > 0 && (
                      <div className="border-t pt-4">
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          📝 Champs personnalisés
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          {selectedVehicle.custom_fields.map((field, fieldIndex) => (
                            <div key={field.id ?? `custom-field-${fieldIndex}`} className="p-4 rounded-lg bg-secondary/50 space-y-1">
                              <p className="text-xs text-muted-foreground">{field.label}</p>
                              <p className="font-mono text-sm">{field.value}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 pt-4 border-t">
                      <Button
                        className="flex-1 shadow-3d-strong hover:glow-effect-strong"
                        onClick={() => {
                          setEditedVehicle(selectedVehicle);
                          setEditPhotoPreview(selectedVehicle.photo || null);
                          setShowEditVehicle(true);
                        }}
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 shadow-3d-strong text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => {
                          handleDeleteVehicle(selectedVehicle.id);
                          setSelectedVehicle(null);
                        }}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Supprimer
                      </Button>
                    </div>
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialog Historique des Assignations */}
      <Dialog open={showAssignmentHistory} onOpenChange={setShowAssignmentHistory}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Historique des assignations
            </DialogTitle>
            <DialogDescription>
              Recherchez par date pour savoir quel chauffeur était assigné
            </DialogDescription>
          </DialogHeader>
          
          {/* Barre de recherche */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par date (ex: 28/01/2026) ou nom de chauffeur..."
                value={assignmentHistorySearch}
                onChange={(e) => setAssignmentHistorySearch(e.target.value)}
                className="pl-9 shadow-3d-strong"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            <div className="h-full overflow-y-auto pr-2 space-y-2">
              {selectedVehicle ? (() => {
                let assignmentHistory = getVehicleAssignmentHistory(selectedVehicle.id);
                
                // Filtrer par recherche
                if (assignmentHistorySearch.trim()) {
                  const searchLower = assignmentHistorySearch.toLowerCase().trim();
                  assignmentHistory = assignmentHistory.filter((assignment) => {
                    const assignmentDate = formatDateFr(assignment.assignment_date).toLowerCase();
                    const unassignmentDate = assignment.unassignment_date 
                      ? formatDateFr(assignment.unassignment_date).toLowerCase() 
                      : '';
                    // Rechercher aussi dans le nom et prénom du chauffeur
                    const driver = drivers.find(d => d.id === assignment.driver_id);
                    const driverFullName = driver 
                      ? `${driver.prenom || ''} ${driver.nom || ''}`.trim().toLowerCase()
                      : (assignment.driver_name || '').toLowerCase();
                    return assignmentDate.includes(searchLower) || 
                           unassignmentDate.includes(searchLower) || 
                           driverFullName.includes(searchLower);
                  });
                }

                if (assignmentHistory.length === 0) {
                  return (
                    <div className="text-center py-8">
                      <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <p className="text-muted-foreground">
                        {assignmentHistorySearch ? "Aucun résultat trouvé" : "Aucun historique d'assignation disponible"}
                      </p>
                    </div>
                  );
                }
                return assignmentHistory.map((assignment) => (
                  <Card key={assignment.id} className="p-3 bg-secondary/50 border border-border">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-muted-foreground">
                            {formatDateFr(assignment.assignment_date)}
                          </span>
                          <span className="text-muted-foreground">→</span>
                          <span className="text-sm font-medium text-muted-foreground">
                            {assignment.unassignment_date ? formatDateFr(assignment.unassignment_date) : 'En cours'}
                          </span>
                          <span className="text-muted-foreground">:</span>
                          <span className="font-semibold text-base">
                            {assignment.driver_name || 'Chauffeur inconnu'}
                          </span>
                        </div>
                      </div>
                      <Badge
                        variant={assignment.status === 'assigned' ? 'default' : 'outline'}
                        className="text-xs flex-shrink-0"
                      >
                        {assignment.status === 'assigned' ? 'Assigné' : 'Désassigné'}
                      </Badge>
                    </div>
                    {assignment.notes && (
                      <p className="text-xs text-muted-foreground italic mt-2 pt-2 border-t border-border">
                        {assignment.notes}
                      </p>
                    )}
                  </Card>
                ));
              })() : null}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAssignmentHistory(false);
                setAssignmentHistorySearch("");
              }}
              className="shadow-3d-strong"
            >
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}