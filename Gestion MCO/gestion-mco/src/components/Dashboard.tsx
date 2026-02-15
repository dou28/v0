import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase, getOrganizationTypeLabel, type OrganizationType } from "../lib/supabase";
import {
  LayoutDashboard,
  Car,
  Users,
  TrendingUp,
  Calendar,
  Wrench,
  FileText,
  StickyNote,
  Menu,
  X,
  FolderOpen,
  Settings as SettingsIcon,
  UserCircle,
  Bell,
  LogOut,
  Edit2,
  UserCog,
  Building2,
  History,
  Shield,
  MapPin,
  Navigation,
  DollarSign,
  CreditCard,
  FileSpreadsheet,
  ExternalLink,
  Loader2,
  Trash2,
  RefreshCw,
  Camera,
  FileScan,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { toast } from "sonner";
import { Card3D } from "./Card3D";
import { GlobalSearch } from "./GlobalSearch";
import { formatDateFr, formatDateShortFr, formatKilometrage, formatNomFamille, formatTitleCase } from "@/utils/formatters";
import { ThemeToggle } from "./ThemeToggle";
import { VehiclesManager } from "./VehiclesManager";
import { DriversManager } from "./DriversManager";
import { CreditsManager } from "./CreditsManager";
import { DocumentsManager } from "./DocumentsManager";
import { StatisticsManager } from "./StatisticsManager";
import { InvoicingManager } from "./InvoicingManager";
import { TvaReport } from "./TvaReport";
import { QuartixView } from "./QuartixView";
import { GeolocationManager } from "./GeolocationManager";
import { MaintenanceManager } from "./MaintenanceManager";
import { TechniciensManager } from "./TechniciensManager";
import { NotesManager } from "./NotesManager";
import { CategoryEditor } from "./CategoryEditor";
import { UserManagement } from "./UserManagement";
import { SettingsDialog } from "./SettingsDialog";
import { MyAccount } from "./MyAccount";
import { OrganizationManagement } from "./OrganizationManagement";
import { AdminHistory } from "./admin/AdminHistory";
import { AccessControl } from "./AccessControl";
import { NotificationsPanel } from "./NotificationsPanel";
import { NotificationSettings } from "./NotificationSettings";
import { FleetAIChat } from "./FleetAIChat";
import { AIAlertsDashboard } from "./AIAlertsDashboard";
import { TarifsManager } from "./TarifsManager";
import { ClientsManager } from "./ClientsManager";
import { PlanningDispatch } from "./features/Planning/PlanningDispatch";
import { StatusBadge, getExpiryStatus } from "./StatusBadge";
import { getRevisionAlertLevel, getKmProchaineRevision, getKmRestantsRevision } from "@/utils/maintenanceAlerts";
import { useNotifications } from "../hooks/useNotifications";
import { useActivity } from "../contexts/ActivityContext";
import { useData } from "../contexts/DataContext";
import { getOrCreateOrganizationSheet, getOrganizationSheetFromDB } from "@/services/googleSheets";
import { forceSheetSync } from "@/services/googleSheetsSync";

// ⚙️ COMPOSANTS SCI pour organisations "Mécanique et Carrosserie"
import { SCIProvider } from "../contexts/SCIContext";
import { SCIWrapper } from "./SCI/SCIWrapper";
import MecaniqueCarrosserieDashboard from "./MecaniqueCarrosserieDashboard";

// Fonction pour obtenir le temps relatif
const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "À l'instant";
  if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
  if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)}h`;
  if (diffInSeconds < 604800) return `Il y a ${Math.floor(diffInSeconds / 86400)}j`;
  return formatDateShortFr(date);
};

type DashboardView = "dashboard" | "vehicles" | "credits" | "drivers" | "documents" | "maintenance" | "techniciens" | "notes" | "category-editor" | "user-management" | "my-account" | "organizations" | "admin-history" | "access-control" | "notification-settings" | "tarifs" | "clients" | "planning" | "statistics" | "invoicing" | "rapport-tva";

interface Category {
  id: string;
  label: string;
  icon: any;
  order: number;
  isDefault: boolean;
  isActive: boolean;
}

interface DashboardProps {
  organizationName: string;
  userEmail: string;
  onLogout: () => void;
  onBackToOrgs?: () => void;
  userTheme?: 'light' | 'dark' | 'system';
  onThemeChange?: (theme: 'light' | 'dark' | 'system') => void;
  userRole?: string;
}

export function Dashboard({ organizationName, userEmail, onLogout, onBackToOrgs, userTheme, onThemeChange, userRole }: DashboardProps) {
  const { getRecentActivities } = useActivity();
  const { vehicles, drivers, notes, interventions, organizationId, loading: dataLoading, refreshData } = useData();
  
  // ⚙️ DÉTECTION DU TYPE D'ORGANISATION
  const [organizationType, setOrganizationType] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | undefined>(undefined);
  
  // Récupérer l'ID de l'utilisateur
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      }
    };
    getUser();
  }, []);
  const [ctVehiclesDialogOpen, setCtVehiclesDialogOpen] = useState(false);
  const [ctVehiclesType, setCtVehiclesType] = useState<"expired" | "soon">("soon");
  const [documentType, setDocumentType] = useState<"CT" | "VP">("CT");
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
  const [revisionDialogType, setRevisionDialogType] = useState<"alert" | "soon">("alert");
  const [driversDialogOpen, setDriversDialogOpen] = useState(false);
  const [driversDocumentType, setDriversDocumentType] = useState<"visite_medicale" | "visite_sistel" | "fco" | "carte_pro">("visite_medicale");
  const [driversStatusType, setDriversStatusType] = useState<"expired" | "soon">("soon");
  
  // Debug logs
  console.log("🎯 Dashboard: vehicles =", vehicles?.length || 0);
  console.log("🎯 Dashboard: drivers =", drivers?.length || 0);
  console.log("🎯 Dashboard: organizationId =", organizationId);
  console.log("🎯 Dashboard: organizationType =", organizationType);
  const { notifications, urgentCount, highCount } = useNotifications(organizationId);
  
  // Protection contre undefined
  const safeNotifications = notifications || [];
  const safeUrgentCount = urgentCount || 0;
  const safeHighCount = highCount || 0;
  const highPriorityCount = safeNotifications.filter(n => n.priority === 'high')?.length || 0;
  
  // Vue par défaut : restaurer la dernière page depuis localStorage
  const storedView = (() => {
    try {
      const s = localStorage.getItem("dashboard_last_view");
      if (s) {
        const v = s as DashboardView;
        if (["dashboard", "vehicles", "credits", "drivers", "documents", "maintenance", "techniciens", "notes", "category-editor", "user-management", "my-account", "organizations", "admin-history", "access-control", "notification-settings", "tarifs", "clients", "planning", "statistics", "invoicing"].includes(v)) return v;
      }
    } catch { /* ignore */ }
    return "dashboard";
  })();
  const [currentView, setCurrentViewState] = useState<DashboardView>(storedView);
  const setCurrentView = (view: DashboardView) => {
    setCurrentViewState(view);
    try { localStorage.setItem("dashboard_last_view", view); } catch { /* ignore */ }
  };
  
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [revenueValue, setRevenueValue] = useState("0");
  const [isEditingRevenue, setIsEditingRevenue] = useState(false);
  const [tempRevenueValue, setTempRevenueValue] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [sheetInfo, setSheetInfo] = useState<{ sheetUrl: string; sheetId: string } | null>(null);
  // Catégories par défaut - référence statique pour éviter les problèmes de dépendance
  const defaultCategories: Category[] = [
    { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard, order: 0, isDefault: true, isActive: true },
    { id: "planning", label: "Planning", icon: Calendar, order: 0.5, isDefault: false, isActive: true },
    { id: "vehicles", label: "Véhicules", icon: Car, order: 1, isDefault: true, isActive: true },
    { id: "credits", label: "Crédit en cours", icon: CreditCard, order: 1.5, isDefault: true, isActive: true },
    { id: "drivers", label: "Chauffeurs", icon: Users, order: 2, isDefault: true, isActive: true },
    { id: "clients", label: "Clients", icon: UserCircle, order: 2.5, isDefault: false, isActive: true },
    { id: "documents", label: "Documents", icon: FolderOpen, order: 3, isDefault: true, isActive: true },
    { id: "quartix", label: "QUARTIX", icon: Navigation, order: 3.25, isDefault: false, isActive: true },
    { id: "geolocalisation", label: "Géolocalisation", icon: MapPin, order: 3.5, isDefault: false, isActive: true },
    { id: "maintenance", label: "Maintenance", icon: Wrench, order: 4, isDefault: false, isActive: true },
    { id: "tarifs", label: "Tarifs", icon: DollarSign, order: 4.5, isDefault: false, isActive: true },
    { id: "notes", label: "Notes", icon: StickyNote, order: 5, isDefault: false, isActive: true },
    { id: "statistics", label: "Statistiques", icon: TrendingUp, order: 5.5, isDefault: false, isActive: true },
    { id: "invoicing", label: "Facturation", icon: FileText, order: 5.75, isDefault: false, isActive: true },
    { id: "rapport-tva", label: "Rapport de TVA", icon: FileText, order: 5.8, isDefault: false, isActive: true },
  ];

  const [categories, setCategories] = useState<Category[]>(defaultCategories);

  // ⚙️ CHARGER LE TYPE D'ORGANISATION
  useEffect(() => {
    const loadOrganizationType = async () => {
      if (!organizationId) {
        console.log('⚠️ Pas d\'organizationId, tentative depuis localStorage...');
        // Fallback : récupérer depuis localStorage
        try {
          const storedOrg = localStorage.getItem('selectedOrg');
          if (storedOrg) {
            const org = JSON.parse(storedOrg);
            if (org.type) {
              console.log('✅ Type récupéré depuis localStorage:', org.type);
              setOrganizationType(org.type);
              return;
            }
          }
        } catch (e) {
          console.warn('⚠️ Erreur parsing selectedOrg:', e);
        }
        return;
      }

      try {
        console.log('🔍 Chargement du type d\'organisation pour:', organizationId);
        const { data, error } = await supabase
          .from('organizations')
          .select('id, name, type')
          .eq('id', organizationId)
          .single();

        if (error) {
          console.error('❌ Erreur lors du chargement du type:', error);
          // Fallback : récupérer depuis localStorage
          try {
            const storedOrg = localStorage.getItem('selectedOrg');
            if (storedOrg) {
              const org = JSON.parse(storedOrg);
              if (org.type && org.id === organizationId) {
                console.log('✅ Type récupéré depuis localStorage (fallback):', org.type);
                setOrganizationType(org.type);
                return;
              }
            }
          } catch (e) {
            console.warn('⚠️ Erreur parsing selectedOrg:', e);
          }
          return;
        }

        if (data) {
          console.log('✅ Organisation chargée:', data);
          console.log('✅ Type d\'organisation:', data.type);
          console.log('✅ Type d\'organisation (=== "planning"):', data.type === 'planning');
          setOrganizationType(data.type);
          
          if (data.type === 'Mécanique et Carrosserie' || data.type === 'mechanic') {
            console.log('🎨 TYPE DÉTECTÉ ! Redirection vers Dashboard MCO (type:', data.type, ')');
          } else if (data.type === 'planning') {
            console.log('📅 ========== TYPE PLANNING DÉTECTÉ ! ==========');
            console.log('📅 Redirection automatique vers PlanningDispatch');
            console.log('📅 currentView actuel:', currentView);
            // Redirection automatique vers le Planning pour les organisations de type "planning"
            setCurrentView('planning');
            console.log('📅 setCurrentView("planning") appelé - le Planning devrait s\'afficher maintenant');
            console.log('📅 ============================================');
          } else {
            console.log('📊 Type normal, Dashboard standard (type:', data.type, ')');
          }
        }
      } catch (err) {
        console.error('❌ Exception lors du chargement du type:', err);
        // Fallback : récupérer depuis localStorage
        try {
          const storedOrg = localStorage.getItem('selectedOrg');
          if (storedOrg) {
            const org = JSON.parse(storedOrg);
            if (org.type) {
              console.log('✅ Type récupéré depuis localStorage (exception fallback):', org.type);
              setOrganizationType(org.type);
            }
          }
        } catch (e) {
          console.warn('⚠️ Erreur parsing selectedOrg:', e);
        }
      }
    };

    loadOrganizationType();
  }, [organizationId]);

  // Charger les informations du Google Sheet
  useEffect(() => {
    const loadSheetInfo = async () => {
      if (!organizationId) return;
      
      try {
        const existingSheet = await getOrganizationSheetFromDB(organizationId);
        if (existingSheet) {
          setSheetInfo({
            sheetUrl: existingSheet.sheet_url,
            sheetId: existingSheet.sheet_id,
          });
        }
      } catch (error) {
        // Ignorer silencieusement si pas de sheet
      }
    };
    
    loadSheetInfo();
  }, [organizationId]);

  const handleCreateGoogleSheet = async () => {
    if (!organizationId || !organizationName) {
      toast.error("Organisation manquante");
      return;
    }

    setCreatingSheet(true);
    try {
      // Vérifier si l'utilisateur a un token Google OAuth
      const { data: { user } } = await supabase.auth.getUser();
      let hasGoogleToken = false;
      if (user) {
        const storageKey = `google_drive_token_${user.id}`;
        const savedToken = localStorage.getItem(storageKey);
        if (savedToken) {
          // Vérifier rapidement si le token est valide
          try {
            const tokenCheck = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${savedToken}`);
            hasGoogleToken = tokenCheck.ok;
          } catch {
            hasGoogleToken = false;
          }
        }
      }
      
      if (!hasGoogleToken) {
        toast.info("💡 Astuce : Connectez-vous à Google Drive dans 'Mon Compte' pour créer les Sheets dans votre Drive personnel (évite les problèmes de quota).", { 
          duration: 8000,
          action: {
            label: "Ouvrir Mon Compte",
            onClick: () => {
              setCurrentView("my-account");
            }
          }
        });
      } else {
        console.log("✅ Token OAuth Google détecté - le Sheet sera créé dans votre Drive personnel");
      }
      
      toast.info("Création du Google Sheet en cours...");
      
      const sheet = await getOrCreateOrganizationSheet(organizationId, organizationName);
      
      setSheetInfo({
        sheetUrl: sheet.sheet_url,
        sheetId: sheet.sheet_id,
      });

      // Synchroniser immédiatement avec les données actuelles
      toast.info("Synchronisation des données en cours...");
      await forceSheetSync(organizationId);

      toast.success("Google Sheet créé et synchronisé avec succès !");
    } catch (error: any) {
      console.error("Erreur création Google Sheet:", error);
      const errorMessage = error.message || "Erreur lors de la création du Google Sheet";
      
      // Si c'est une erreur de quota, ajouter un bouton pour ouvrir "Mon Compte"
      if (errorMessage.includes("QUOTA DE STOCKAGE")) {
        toast.error(errorMessage, {
          duration: 10000,
          action: {
            label: "Connecter Google Drive",
            onClick: () => {
              setCurrentView("my-account");
            }
          }
        });
      } else if (errorMessage.includes('401') || errorMessage.includes('Invalid JWT')) {
        // Si c'est une erreur 401 JWT, afficher un message spécial avec un lien
        toast.error(errorMessage, {
          duration: 15000,
          action: {
            label: "Ouvrir Dashboard Supabase",
            onClick: () => {
              window.open('https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets', '_blank');
            }
          }
        });
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setCreatingSheet(false);
    }
  };


  // Load settings (revenue and categories)
  useEffect(() => {
    const loadSettings = async () => {
      if (!organizationId) return;

      try {
        console.log("🔍 Chargement settings pour organizationId:", organizationId);
        const { data, error } = await supabase
          .from('organization_settings')
          .select('settings')
          .eq('organization_id', organizationId)
          .maybeSingle();

        console.log("🔍 Résultat requête Supabase:", { 
          data: data ? (Array.isArray(data) ? `Array(${data.length})` : typeof data) : null, 
          dataType: data ? (Array.isArray(data) ? 'array' : typeof data) : 'null',
          hasSettings: data && !Array.isArray(data) && data.settings ? 'yes' : 'no',
          error: error ? { code: error.code, message: error.message } : null 
        });

        if (error && error.code !== 'PGRST116') {
          // Erreur autre que "pas de résultat" - ne pas réinitialiser les catégories
          console.error("❌ Erreur chargement settings:", error);
          return;
        }

        // Gérer le cas où data est un tableau (ne devrait pas arriver avec maybeSingle, mais sécurité)
        const settingsData = Array.isArray(data) ? data[0] : data;

        if (settingsData && settingsData.settings) {
          console.log("✅ Settings trouvés:", Object.keys(settingsData.settings));
          console.log("📦 Contenu settings.categories:", settingsData.settings.categories);
          
          if (settingsData.settings.revenue) {
            setRevenueValue(settingsData.settings.revenue);
          }
          if (settingsData.settings.categories && Array.isArray(settingsData.settings.categories) && settingsData.settings.categories.length > 0) {
            // Utiliser UNIQUEMENT les catégories sauvegardées par l'utilisateur
            // Ne JAMAIS ré-ajouter automatiquement les catégories supprimées
            const savedCategories = settingsData.settings.categories;
            console.log("📋 Catégories chargées depuis Supabase:", savedCategories.length);
            
            const defaultCategoriesMap = new Map(defaultCategories.map(c => [c.id, c]));
            
            // Reconstruire UNIQUEMENT les catégories sauvegardées en préservant les icônes des defaults
            const restoredCategories = savedCategories.map((savedCat: any) => {
              const defaultCat = defaultCategoriesMap.get(savedCat.id);
              if (defaultCat) {
                // Préserver l'icône et les propriétés par défaut, mais respecter isActive sauvegardé
                return {
                  ...defaultCat,
                  ...savedCat,
                  icon: defaultCat.icon, // Preserve icon from default
                  // Respecter isActive sauvegardé (ne pas forcer à true)
                  isActive: savedCat.isActive !== undefined ? savedCat.isActive : defaultCat.isActive
                };
              }
              // Si la catégorie n'existe plus dans les defaults, la garder quand même
              return savedCat;
            });
            
            // Utiliser uniquement les catégories restaurées (pas de ré-injection)
            const mergedCategories = restoredCategories
              .sort((a, b) => a.order - b.order);
            
            console.log("✅ Catégories restaurées:", mergedCategories.length, "catégories");
            setCategories(mergedCategories);
          } else {
            // Pas de catégories sauvegardées - ne pas écraser l'état actuel
            console.log("ℹ️ Aucune catégorie sauvegardée, utilisation des defaults (première fois)");
            setRevenueValue("0");
          }
        } else if (!error) {
          console.log("ℹ️ Aucun settings trouvé, première utilisation");
          setRevenueValue("0");
        }
      } catch (e) {
        console.error("Erreur lors du chargement des settings:", e);
        // Ne pas réinitialiser les catégories en cas d'erreur
      }
    };
    loadSettings();
  }, [organizationId]);

  const handleUpdateCategories = async (newCategories: Category[]) => {
    console.log("💾 Sauvegarde catégories:", newCategories.length, "catégories");
    console.log("💾 IDs des catégories:", newCategories.map(c => c.id));
    
    setCategories(newCategories);

    if (organizationId) {
      try {
        const { data: existingData } = await supabase
          .from('organization_settings')
          .select('settings')
          .eq('organization_id', organizationId)
          .single();

        // Strip icons before saving to JSON
        const categoriesToSave = newCategories.map(({ icon, ...rest }) => rest);
        
        console.log("💾 Catégories à sauvegarder (sans icônes):", categoriesToSave.length);
        console.log("💾 IDs sauvegardés:", categoriesToSave.map(c => c.id));

        const newSettings = {
          ...(existingData?.settings || {}),
          categories: categoriesToSave
        };

        const { error } = await supabase
          .from('organization_settings')
          .upsert({
            organization_id: organizationId,
            settings: newSettings,
            updated_at: new Date().toISOString()
          });

        if (error) {
          console.error("❌ Erreur sauvegarde categories:", error);
          toast.error("Erreur lors de la sauvegarde du menu");
        } else {
          console.log("✅ Catégories sauvegardées avec succès");
          toast.success("Menu mis à jour");
        }
      } catch (e) {
        console.error("❌ Exception sauvegarde categories:", e);
        toast.error("Erreur lors de la sauvegarde du menu");
      }
    } else {
      console.warn("⚠️ Pas d'organizationId, impossible de sauvegarder");
    }
  };

  const navItems = categories
    .filter(cat => cat.isActive)
    .filter(cat => {
      // QUARTIX est uniquement pour Marchand & CO
      if (cat.id === "quartix" && organizationName !== "Marchand & CO") {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.order - b.order);

  const activeNotes = notes.filter(n => !n.completed);
  const urgentNotes = activeNotes.filter(n => n.priority === 'urgent');
  const recentActivities = getRecentActivities();

  const handleEditRevenue = () => {
    setTempRevenueValue(revenueValue);
    setIsEditingRevenue(true);
  };

  const handleSaveRevenue = async () => {
    setRevenueValue(tempRevenueValue);
    setIsEditingRevenue(false);

    if (organizationId) {
      try {
        // First get existing settings
        const { data: existingData } = await supabase
          .from('organization_settings')
          .select('settings')
          .eq('organization_id', organizationId)
          .single();

        const newSettings = {
          ...(existingData?.settings || {}),
          revenue: tempRevenueValue
        };

        const { error } = await supabase
          .from('organization_settings')
          .upsert({
            organization_id: organizationId,
            settings: newSettings,
            updated_at: new Date().toISOString()
          });

        if (error) {
          console.error("Error saving revenue:", error);
          toast.error("Erreur lors de la sauvegarde du revenu");
        } else {
          toast.success("Revenu mis à jour");
        }
      } catch (e) {
        console.error("Error:", e);
      }
    }
  };

  const handleCancelRevenue = () => {
    setIsEditingRevenue(false);
    setTempRevenueValue("");
  };

  // Calculer les dépenses totales (forcer cout en nombre pour éviter concaténation de chaînes)
  const totalDepenses = interventions.reduce((sum, int) => sum + (Number(int.cout) || 0), 0);
  const totalDepensesFormatted = totalDepenses >= 1000 
    ? `${(totalDepenses / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })} K €` 
    : `${Number(totalDepenses).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

  // Stats dynamiques
  const stats = [
    { label: "Véhicules actifs", value: vehicles.length.toString(), color: "from-blue-500 to-blue-600", editable: false },
    { label: "Chauffeurs", value: drivers.length.toString(), color: "from-green-500 to-green-600", editable: false },
    { label: "Dépenses en frais de véhicule", value: totalDepensesFormatted, color: "from-purple-500 to-purple-600", editable: false },
    { label: "Revenus", value: `${revenueValue}K `, color: "from-orange-500 to-orange-600", editable: true },
  ];

  // Stats par places
  const vehiclesBySeats = [
    { label: "Véhicules 5 places", value: vehicles.filter(v => v.nombre_places === 5).length.toString(), color: "from-cyan-500 to-cyan-600" },
    { label: "Véhicules 7 places", value: vehicles.filter(v => v.nombre_places === 7).length.toString(), color: "from-teal-500 to-teal-600" },
    { label: "Véhicules 9 places", value: vehicles.filter(v => v.nombre_places === 9).length.toString(), color: "from-emerald-500 to-emerald-600" },
    { label: "Véhicules TPMR", value: vehicles.filter(v => v.isTpmr).length.toString(), color: "from-purple-500 to-purple-600" },
  ];

  // PRIORITÉ ABSOLUE : Si on est en mode planning, garder le Header mais afficher PlanningDispatch
  // On ne return pas directement ici, on va rendre le Header + PlanningDispatch dans le return principal

  // ⚙️ SI C'EST UNE ORGANISATION "MÉCANIQUE ET CARROSSERIE" (ou ancien type "mechanic"), UTILISER LE DASHBOARD DÉDIÉ
  if (organizationType === 'Mécanique et Carrosserie' || organizationType === 'mechanic') {
    console.log('🎨 Redirection vers MecaniqueCarrosserieDashboard (type:', organizationType, ')');
    return (
      <MecaniqueCarrosserieDashboard
        organizationId={organizationId}
        organizationName={organizationName}
        userEmail={userEmail}
        userRole={userRole}
        onLogout={onLogout}
        onBackToOrgs={onBackToOrgs}
        isDarkMode={userTheme === 'dark' || userTheme === 'system'}
      />
    );
  }

  // MODE PLANNING : Garder le Header, afficher PlanningDispatch en dessous
  const isPlanningMode = currentView === 'planning';

  // Détecter Android pour ajuster le layout
  const isAndroid = (() => {
    if (typeof window === 'undefined') return false;
    return (
      (window as any).Capacitor?.getPlatform() === 'android' ||
      /android/i.test(navigator.userAgent)
    );
  })();

  return (
    <div 
      className={`flex flex-col bg-gradient-to-br from-background via-background to-primary/5 ${isAndroid ? '' : 'overflow-hidden'}`}
      style={{
        position: isAndroid ? 'relative' : 'fixed',
        top: isAndroid ? 'auto' : 0,
        left: isAndroid ? 'auto' : 0,
        width: '100%',
        height: isAndroid ? 'auto' : '100vh',
        minHeight: isAndroid ? '100vh' : '100vh',
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
        overflowY: isAndroid ? 'visible' : 'hidden',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y'
      }}
    >
      {/* Header 3D */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`${isAndroid ? 'relative' : 'sticky'} top-0 z-50 backdrop-blur-xl bg-transparent border-b-0 shadow-none`}
        style={{
          position: isAndroid ? 'relative' : 'sticky'
        }}
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.6 }}
                className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-3d-strong"
              >
                <Car className="h-6 w-6 text-white" />
              </motion.div>
              <div className="hidden sm:block">
                <h1 className="text-xl tracking-tight">FleetManager Pro</h1>
                <p className="text-xs text-muted-foreground">
                  {organizationName}
                  {organizationType && (
                    <span className="text-muted-foreground/80"> • {getOrganizationTypeLabel(organizationType as OrganizationType)}</span>
                  )}
                </p>
              </div>
            </div>

            {/* Barre de recherche globale */}
            <div className="hidden lg:block flex-1 max-w-2xl mx-4">
              <GlobalSearch />
            </div>

            <div className="flex items-center gap-3">
              {/* Assistant IA unifié : Chat + Raccourcis (@, import Excel) */}
              <FleetAIChat organizationId={organizationId} />
              {/* Notifications */}
              <NotificationsPanel organizationId={organizationId} userRole={userRole} />

              <ThemeToggle userTheme={userTheme} onThemeChange={onThemeChange} />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button variant="outline" size="icon" className="rounded-full shadow-3d-strong">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>
                          {userEmail.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </motion.div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 shadow-3d-strong">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm">Mon compte</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {userEmail}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setCurrentView("my-account")}>
                    <UserCircle className="mr-2 h-4 w-4" />
                    Mon compte
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCurrentView("category-editor")}>
                    <Edit2 className="mr-2 h-4 w-4" />
                    Mode édition
                  </DropdownMenuItem>
                  
                  {/* Options admin uniquement */}
                  {userRole === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setCurrentView("user-management")}>
                        <UserCog className="mr-2 h-4 w-4" />
                        Gestion utilisateurs
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView("organizations")}>
                        <Building2 className="mr-2 h-4 w-4" />
                        Gestion organisations
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView("notification-settings")}>
                        <Bell className="mr-2 h-4 w-4" />
                        Gestion des notifications
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView("admin-history")}>
                        <History className="mr-2 h-4 w-4" />
                        Historique (Admin)
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView("access-control")}>
                        <Shield className="mr-2 h-4 w-4" />
                        Gestion des accès
                      </DropdownMenuItem>
                    </>
                  )}
                  
                  {/* Options managers et admins */}
                  {(userRole === "admin" || userRole === "manager") && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setCurrentView("vehicles")}>
                        <Car className="mr-2 h-4 w-4" />
                        Gestion véhicules
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView("drivers")}>
                        <Users className="mr-2 h-4 w-4" />
                        Gestion chauffeurs
                      </DropdownMenuItem>
                    </>
                  )}
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSettingsOpen(true)}>
                    <SettingsIcon className="mr-2 h-4 w-4" />
                    Paramètres
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {onBackToOrgs && (
                    <DropdownMenuItem onClick={onBackToOrgs}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Changer d'entreprise
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={onLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>

          {/* Barre de recherche mobile */}
          <div className="lg:hidden mt-4">
            <GlobalSearch />
          </div>
        </div>
      </motion.header>

      {/* Si mode Planning, afficher PlanningDispatch directement sous le Header - SANS SIDEBAR */}
      {isPlanningMode ? (
        <div 
          className={`flex-1 w-full ${isAndroid ? '' : 'overflow-hidden'}`}
          style={{ 
            height: isAndroid ? 'auto' : 'calc(100vh - 6rem)', // Hauteur totale moins le header (~6rem)
            minHeight: isAndroid ? 'calc(100vh - 6rem)' : 'auto',
            overflowX: 'hidden',
            overflowY: isAndroid ? 'visible' : 'hidden',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          <PlanningDispatch 
            organizationId={organizationId} 
            userRole={userRole} 
            userId={userId}
          />
        </div>
      ) : (
        <div 
          id="main-scroll-container" 
          className={`flex-1 overflow-x-hidden ${isAndroid ? '' : 'overflow-y-auto'}`}
          style={{ 
            maxHeight: isAndroid ? 'none' : 'calc(100vh - 8rem)',
            overflowY: isAndroid ? 'visible' : 'auto',
            WebkitOverflowScrolling: 'touch',
            overscrollBehaviorY: 'contain',
            touchAction: 'pan-y'
          }}
        >
          <div className="container mx-auto px-4 py-6 max-w-[1800px]">
            <div className="flex gap-6">
            {/* Sidebar - Desktop */}
            <motion.aside
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="hidden md:block w-64 space-y-2 flex-shrink-0"
            >
            {/* Message d'aide */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20"
            >
              <p className="text-xs text-blue-600 dark:text-blue-400">
                💡 <span className="font-medium">Astuce:</span> Accédez au{" "}
                <button
                  onClick={() => setCurrentView("category-editor")}
                  className="underline hover:text-blue-700 dark:hover:text-blue-300"
                >
                  mode édition
                </button>{" "}
                pour personnaliser ce menu
              </p>
            </motion.div>

            {navItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ x: 5 }}
              >
                <Button
                  variant={currentView === item.id ? "default" : "ghost"}
                  className={`w-full justify-start group shadow-3d-strong ${
                    currentView === item.id ? "glow-effect-strong" : ""
                  }`}
                  onClick={() => setCurrentView(item.id)}
                >
                  <item.icon className="mr-3 h-5 w-5 group-hover:scale-110 transition-transform" />
                  {item.label}
                </Button>
              </motion.div>
            ))}
          </motion.aside>

          {/* Mobile Menu */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-background/95 backdrop-blur-sm md:hidden"
                onClick={() => setMobileMenuOpen(false)}
              >
                <motion.div
                  initial={{ x: -100 }}
                  animate={{ x: 0 }}
                  exit={{ x: -100 }}
                  className="w-64 h-full bg-card border-r p-4 space-y-2 shadow-3d-strong"
                  onClick={(e) => e.stopPropagation()}
                >
                  {navItems.map((item) => (
                    <Button
                      key={item.id}
                      variant={currentView === item.id ? "default" : "ghost"}
                      className="w-full justify-start"
                      onClick={() => {
                        setCurrentView(item.id);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <item.icon className="mr-3 h-5 w-5" />
                      {item.label}
                    </Button>
                  ))}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Content */}
          <main className="flex-1 min-w-0 overflow-x-hidden" style={{ minHeight: '100%' }}>
            <AnimatePresence mode="wait">
              {currentView === "dashboard" && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                      <h2 className="text-3xl tracking-tight">Tableau de bord</h2>
                      <p className="text-muted-foreground">Vue d'ensemble de votre flotte</p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {vehicles.length === 0 && drivers.length === 0 && organizationId && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="shadow-3d-strong border-amber-500/30 hover:bg-amber-500/10"
                          onClick={async () => {
                            toast.info("Rechargement des données…");
                            await refreshData();
                            toast.success("Données rechargées.");
                          }}
                          disabled={dataLoading}
                        >
                          {dataLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="mr-2 h-4 w-4" />
                          )}
                          Recharger les données
                        </Button>
                      )}
                      {sheetInfo ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="shadow-3d-strong"
                            onClick={() => {
                              const sheetId = sheetInfo.sheetId?.trim();
                              if (sheetId) {
                                const editUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
                                window.open(editUrl, '_blank', 'noopener,noreferrer');
                                toast.info(
                                  "Ouverture du Sheet dans un nouvel onglet. Si la page reste sur « Chargement en cours », le Sheet n'est peut‑être pas partagé avec votre compte : créez-le depuis Mon Compte après connexion à Google pour qu'il soit dans votre Drive.",
                                  { duration: 8000 }
                                );
                              } else {
                                toast.error("ID du Sheet manquant. Recréez le Sheet depuis « Créer le Sheet de l'Organisation ».");
                              }
                            }}
                          >
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Ouvrir le Sheet
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="shadow-3d-strong bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20"
                            onClick={async () => {
                              setCreatingSheet(true);
                              try {
                                toast.info("Synchronisation complète en cours...");
                                await forceSheetSync(organizationId!);
                                toast.success("✅ Sheet synchronisé avec toutes les données actuelles !");
                              } catch (error: any) {
                                const errorMessage = error.message || "Erreur lors de la synchronisation";
                                
                                // Si c'est une erreur 401 JWT, afficher un message spécial avec un lien
                                if (errorMessage.includes('401') || errorMessage.includes('Invalid JWT')) {
                                  toast.error(errorMessage, {
                                    duration: 15000,
                                    action: {
                                      label: "Ouvrir Dashboard Supabase",
                                      onClick: () => {
                                        window.open('https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions/google-sheets', '_blank');
                                      }
                                    }
                                  });
                                } else {
                                  toast.error(errorMessage);
                                }
                              } finally {
                                setCreatingSheet(false);
                              }
                            }}
                            disabled={creatingSheet}
                          >
                            {creatingSheet ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Sync...
                              </>
                            ) : (
                              <>
                                <FileSpreadsheet className="mr-2 h-4 w-4" />
                                Synchroniser
                              </>
                            )}
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="shadow-3d-strong"
                          onClick={handleCreateGoogleSheet}
                          disabled={creatingSheet}
                        >
                          {creatingSheet ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Création...
                            </>
                          ) : (
                            <>
                              <FileSpreadsheet className="mr-2 h-4 w-4" />
                              Créer le Sheet de l'Organisation
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Alertes IA (crédit proche, km anormal) */}
                  <AIAlertsDashboard vehicles={vehicles} />

                  {/* Mobile : boutons géants (photo, scanner, véhicules) — masqués sur desktop */}
                  <div className="md:hidden grid grid-cols-2 gap-4">
                    <Button
                      size="lg"
                      className="h-20 text-base font-semibold gap-2 shadow-lg"
                      onClick={() => setCurrentView("vehicles")}
                    >
                      <Car className="h-8 w-8 shrink-0" />
                      Véhicules
                    </Button>
                    <Button
                      size="lg"
                      variant="secondary"
                      className="h-20 text-base font-semibold gap-2 shadow-lg"
                      onClick={() => setCurrentView("vehicles")}
                    >
                      <FileScan className="h-8 w-8 shrink-0" />
                      Scanner facture
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-20 text-base font-semibold gap-2 col-span-2"
                      onClick={() => setCurrentView("documents")}
                    >
                      <Camera className="h-8 w-8 shrink-0" />
                      Photos & documents
                    </Button>
                  </div>

                  {/* Stats Grid — graphiques détaillés sur desktop ; masqué sur mobile */}
                  <div className="max-md:hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats.map((stat, index) => (
                      <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 20, rotateX: -20 }}
                        animate={{ opacity: 1, y: 0, rotateX: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <Card3D>
                          <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-purple-500/20 transition-all duration-300">
                            <div className="space-y-2">
                              <p className="text-sm text-purple-300 font-medium">{stat.label}</p>
                              <div className="flex items-baseline gap-2">
                                {stat.editable ? (
                                  isEditingRevenue ? (
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={tempRevenueValue}
                                        onChange={(e) => setTempRevenueValue(e.target.value)}
                                        className="w-16 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      />
                                      <Button
                                        size="sm"
                                        className="shadow-3d-strong hover:glow-effect-strong"
                                        onClick={handleSaveRevenue}
                                      >
                                        Sauvegarder
                                      </Button>
                                      <Button
                                        size="sm"
                                        className="shadow-3d-strong hover:glow-effect-strong"
                                        onClick={handleCancelRevenue}
                                      >
                                        Annuler
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <p className="text-3xl tracking-tight">{stat.value}</p>
                                      <Button
                                        size="sm"
                                        className="shadow-3d-strong hover:glow-effect-strong"
                                        onClick={handleEditRevenue}
                                      >
                                        Éditer
                                      </Button>
                                    </div>
                                  )
                                ) : (
                                  <p className="text-3xl tracking-tight">{stat.value}</p>
                                )}
                              </div>
                            </div>
                          </Card>
                        </Card3D>
                      </motion.div>
                    ))}
                  </div>

                  {/* Vehicles by Seats Grid — desktop */}
                  <div className="max-md:hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {vehiclesBySeats.map((item, index) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 20, rotateX: -20 }}
                        animate={{ opacity: 1, y: 0, rotateX: 0 }}
                        transition={{ delay: 0.4 + index * 0.1 }}
                      >
                        <Card3D>
                          <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-blue-500/20 transition-all duration-300">
                            <div className="space-y-2">
                              <p className="text-sm text-blue-300 font-medium">{item.label}</p>
                              <p className="text-3xl tracking-tight text-white font-bold">{item.value}</p>
                            </div>
                          </Card>
                        </Card3D>
                      </motion.div>
                    ))}
                  </div>

                  {/* Alertes Visuelles Néon — graphiques détaillés desktop */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="space-y-4 max-md:hidden"
                  >
                    <h3 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                      État de la Flotte
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* Véhicules nécessitant une attention */}
                      <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-purple-500/20 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-white">Véhicules</h4>
                            <Car className="h-5 w-5 text-purple-400" />
                          </div>
                          <div className="space-y-2">
                            {vehicles.length === 0 ? (
                              <StatusBadge level="warning" label="Aucun véhicule" size="sm" />
                            ) : (
                              <>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-muted-foreground">Total</span>
                                  <StatusBadge 
                                    level={vehicles.length > 0 ? "success" : "warning"} 
                                    label={`${vehicles.length} véhicule${vehicles.length > 1 ? 's' : ''}`}
                                    size="sm"
                                    icon={false}
                                  />
                                </div>
                                {/* On peut ajouter ici la logique pour les véhicules nécessitant une attention */}
                              </>
                            )}
                          </div>
                        </div>
                      </Card>

                      {/* Date butoir véhicules */}
                      <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-orange-500/20 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-white">Date butoir véhicules</h4>
                            <FileText className="h-5 w-5 text-orange-400" />
                          </div>
                          <div className="space-y-2">
                            {(() => {
                              // Filtrer les véhicules avec CT expiré ou proche (30 jours)
                              const vehiclesWithExpiredCTList = vehicles.filter(v => {
                                if (!v.controle_technique) return false;
                                try {
                                  return getExpiryStatus(v.controle_technique, 30) === "danger";
                                } catch (e) {
                                  console.error("Erreur calcul CT pour véhicule", v.id, e);
                                  return false;
                                }
                              });

                              const vehiclesWithSoonCTList = vehicles.filter(v => {
                                if (!v.controle_technique) return false;
                                try {
                                  return getExpiryStatus(v.controle_technique, 30) === "warning";
                                } catch (e) {
                                  console.error("Erreur calcul CT pour véhicule", v.id, e);
                                  return false;
                                }
                              });

                              // Filtrer les véhicules avec VP expiré ou proche (30 jours)
                              const vehiclesWithExpiredVPList = vehicles.filter(v => {
                                if (!v.date_vp) return false;
                                try {
                                  return getExpiryStatus(v.date_vp, 30) === "danger";
                                } catch (e) {
                                  console.error("Erreur calcul VP pour véhicule", v.id, e);
                                  return false;
                                }
                              });

                              const vehiclesWithSoonVPList = vehicles.filter(v => {
                                if (!v.date_vp) return false;
                                try {
                                  return getExpiryStatus(v.date_vp, 30) === "warning";
                                } catch (e) {
                                  console.error("Erreur calcul VP pour véhicule", v.id, e);
                                  return false;
                                }
                              });

                              const vehiclesWithExpiredCT = vehiclesWithExpiredCTList.length;
                              const vehiclesWithSoonCT = vehiclesWithSoonCTList.length;
                              const vehiclesWithExpiredVP = vehiclesWithExpiredVPList.length;
                              const vehiclesWithSoonVP = vehiclesWithSoonVPList.length;

                              // Debug pour voir ce qui se passe
                              const sampleVehicle = vehicles.find(v => v.controle_technique);
                              if (sampleVehicle) {
                                const ctDate = new Date(sampleVehicle.controle_technique);
                                const now = new Date();
                                const diffDays = Math.ceil((ctDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                                const status = getExpiryStatus(sampleVehicle.controle_technique, 30);
                                console.log("📊 Date butoir véhicules:", {
                                  totalVehicles: vehicles.length,
                                  vehiclesWithCT: vehicles.filter(v => v.controle_technique).length,
                                  vehiclesWithVP: vehicles.filter(v => v.date_vp).length,
                                  expiredCT: vehiclesWithExpiredCT,
                                  soonCT: vehiclesWithSoonCT,
                                  expiredVP: vehiclesWithExpiredVP,
                                  soonVP: vehiclesWithSoonVP,
                                  sampleCT: sampleVehicle.controle_technique,
                                  sampleCTDate: formatDateFr(ctDate),
                                  sampleCTDays: diffDays,
                                  sampleCTStatus: status
                                });
                              } else {
                                console.log("📊 Date butoir véhicules:", {
                                  totalVehicles: vehicles.length,
                                  vehiclesWithCT: vehicles.filter(v => v.controle_technique).length,
                                  vehiclesWithVP: vehicles.filter(v => v.date_vp).length,
                                  expiredCT: vehiclesWithExpiredCT,
                                  soonCT: vehiclesWithSoonCT,
                                  expiredVP: vehiclesWithExpiredVP,
                                  soonVP: vehiclesWithSoonVP,
                                  message: "Aucun véhicule avec CT trouvé"
                                });
                              }

                              // Debug pour voir ce qui se passe
                              console.log("📊 Date butoir véhicules:", {
                                totalVehicles: vehicles.length,
                                vehiclesWithCT: vehicles.filter(v => v.controle_technique).length,
                                vehiclesWithVP: vehicles.filter(v => v.date_vp).length,
                                expiredCT: vehiclesWithExpiredCT,
                                soonCT: vehiclesWithSoonCT,
                                expiredVP: vehiclesWithExpiredVP,
                                soonVP: vehiclesWithSoonVP
                              });

                              return (
                                <>
                                  {vehiclesWithExpiredCT > 0 && (
                                    <button
                                      onClick={() => {
                                        setDocumentType("CT");
                                        setCtVehiclesType("expired");
                                        setCtVehiclesDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${vehiclesWithExpiredCT} CT expiré${vehiclesWithExpiredCT > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {vehiclesWithSoonCT > 0 && (
                                    <button
                                      onClick={() => {
                                        setDocumentType("CT");
                                        setCtVehiclesType("soon");
                                        setCtVehiclesDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${vehiclesWithSoonCT} CT à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  {vehiclesWithExpiredVP > 0 && (
                                    <button
                                      onClick={() => {
                                        setDocumentType("VP");
                                        setCtVehiclesType("expired");
                                        setCtVehiclesDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${vehiclesWithExpiredVP} VP expirée${vehiclesWithExpiredVP > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {vehiclesWithSoonVP > 0 && (
                                    <button
                                      onClick={() => {
                                        setDocumentType("VP");
                                        setCtVehiclesType("soon");
                                        setCtVehiclesDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${vehiclesWithSoonVP} VP à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  {/* Afficher un message si aucun véhicule n'a de dates renseignées */}
                                  {vehicles.length > 0 && 
                                   vehicles.filter(v => v.controle_technique || v.date_vp).length === 0 && (
                                    <StatusBadge 
                                      level="warning" 
                                      label="Aucune date CT/VP renseignée"
                                      size="sm"
                                    />
                                  )}
                                  {/* Afficher "Tous les documents OK" seulement si des dates existent et sont toutes OK */}
                                  {vehiclesWithExpiredCT === 0 && vehiclesWithSoonCT === 0 && vehiclesWithExpiredVP === 0 && vehiclesWithSoonVP === 0 && 
                                   vehicles.length > 0 && 
                                   vehicles.filter(v => v.controle_technique || v.date_vp).length > 0 && (
                                    <StatusBadge 
                                      level="success" 
                                      label="Tous les documents OK"
                                      size="sm"
                                    />
                                  )}
                                  {vehicles.length === 0 && (
                                    <StatusBadge 
                                      level="warning" 
                                      label="Aucun véhicule"
                                      size="sm"
                                    />
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </Card>

                      {/* Alertes révision (km) */}
                      <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-amber-500/20 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-white">Alertes révision</h4>
                            <Wrench className="h-5 w-5 text-amber-400" />
                          </div>
                          <div className="space-y-2">
                            {(() => {
                              const vehiclesRevisionAlert = vehicles.filter(v => getRevisionAlertLevel(v) === "danger");
                              const vehiclesRevisionSoon = vehicles.filter(v => getRevisionAlertLevel(v) === "warning");
                              return (
                                <>
                                  {vehiclesRevisionAlert.length > 0 && (
                                    <button
                                      onClick={() => {
                                        setRevisionDialogType("alert");
                                        setRevisionDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge
                                        level="danger"
                                        label={`${vehiclesRevisionAlert.length} ALERTE RÉVISION`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {vehiclesRevisionSoon.length > 0 && (
                                    <button
                                      onClick={() => {
                                        setRevisionDialogType("soon");
                                        setRevisionDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge
                                        level="warning"
                                        label={`${vehiclesRevisionSoon.length} Révision proche`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  {vehiclesRevisionAlert.length === 0 && vehiclesRevisionSoon.length === 0 && vehicles.length > 0 && (
                                    <StatusBadge level="success" label="Révisions à jour" size="sm" />
                                  )}
                                  {vehicles.length === 0 && (
                                    <StatusBadge level="warning" label="Aucun véhicule" size="sm" />
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </Card>

                      {/* Date butoir chauffeurs */}
                      <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-blue-500/20 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-white">Date butoir chauffeurs</h4>
                            <Users className="h-5 w-5 text-blue-400" />
                          </div>
                          <div className="space-y-2">
                            {(() => {
                              // Filtrer les chauffeurs avec visite médicale expirée ou proche (30 jours)
                              const driversWithExpiredVisiteMedicale = drivers.filter(d => {
                                if (!d.visite_medicale) return false;
                                return getExpiryStatus(d.visite_medicale, 30) === "danger";
                              }).length;
                              const driversWithSoonVisiteMedicale = drivers.filter(d => {
                                if (!d.visite_medicale) return false;
                                return getExpiryStatus(d.visite_medicale, 30) === "warning";
                              }).length;

                              // Filtrer les chauffeurs avec visite SISTEL expirée ou proche (30 jours)
                              const driversWithExpiredVisiteSistel = drivers.filter(d => {
                                if (!d.visite_sistel) return false;
                                return getExpiryStatus(d.visite_sistel, 30) === "danger";
                              }).length;
                              const driversWithSoonVisiteSistel = drivers.filter(d => {
                                if (!d.visite_sistel) return false;
                                return getExpiryStatus(d.visite_sistel, 30) === "warning";
                              }).length;

                              // Filtrer les chauffeurs avec FCO expirée ou proche (30 jours)
                              const driversWithExpiredFCO = drivers.filter(d => {
                                if (!d.fco_date) return false;
                                return getExpiryStatus(d.fco_date, 30) === "danger";
                              }).length;
                              const driversWithSoonFCO = drivers.filter(d => {
                                if (!d.fco_date) return false;
                                return getExpiryStatus(d.fco_date, 30) === "warning";
                              }).length;

                              // Filtrer les chauffeurs avec Carte PRO expirée ou proche (30 jours)
                              const driversWithExpiredCartePro = drivers.filter(d => {
                                if (!d.carte_pro_validite) return false;
                                return getExpiryStatus(d.carte_pro_validite, 30) === "danger";
                              }).length;
                              const driversWithSoonCartePro = drivers.filter(d => {
                                if (!d.carte_pro_validite) return false;
                                return getExpiryStatus(d.carte_pro_validite, 30) === "warning";
                              }).length;

                              return (
                                <>
                                  {/* Visite médicale */}
                                  {driversWithExpiredVisiteMedicale > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("visite_medicale");
                                        setDriversStatusType("expired");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${driversWithExpiredVisiteMedicale} Visite médicale expirée${driversWithExpiredVisiteMedicale > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {driversWithSoonVisiteMedicale > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("visite_medicale");
                                        setDriversStatusType("soon");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${driversWithSoonVisiteMedicale} Visite médicale à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  
                                  {/* Visite SISTEL */}
                                  {driversWithExpiredVisiteSistel > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("visite_sistel");
                                        setDriversStatusType("expired");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${driversWithExpiredVisiteSistel} Visite SISTEL expirée${driversWithExpiredVisiteSistel > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {driversWithSoonVisiteSistel > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("visite_sistel");
                                        setDriversStatusType("soon");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${driversWithSoonVisiteSistel} Visite SISTEL à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  
                                  {/* FCO */}
                                  {driversWithExpiredFCO > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("fco");
                                        setDriversStatusType("expired");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${driversWithExpiredFCO} FCO expirée${driversWithExpiredFCO > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {driversWithSoonFCO > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("fco");
                                        setDriversStatusType("soon");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${driversWithSoonFCO} FCO à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  
                                  {/* Carte PRO */}
                                  {driversWithExpiredCartePro > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("carte_pro");
                                        setDriversStatusType("expired");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="danger" 
                                        label={`${driversWithExpiredCartePro} Carte PRO expirée${driversWithExpiredCartePro > 1 ? 's' : ''}`}
                                        size="sm"
                                        pulse
                                      />
                                    </button>
                                  )}
                                  {driversWithSoonCartePro > 0 && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDriversDocumentType("carte_pro");
                                        setDriversStatusType("soon");
                                        setDriversDialogOpen(true);
                                      }}
                                      className="w-full text-left"
                                    >
                                      <StatusBadge 
                                        level="warning" 
                                        label={`${driversWithSoonCartePro} Carte PRO à renouveler`}
                                        size="sm"
                                      />
                                    </button>
                                  )}
                                  
                                  {driversWithExpiredVisiteMedicale === 0 && driversWithSoonVisiteMedicale === 0 &&
                                   driversWithExpiredVisiteSistel === 0 && driversWithSoonVisiteSistel === 0 &&
                                   driversWithExpiredFCO === 0 && driversWithSoonFCO === 0 &&
                                   driversWithExpiredCartePro === 0 && driversWithSoonCartePro === 0 && drivers.length > 0 && (
                                    <StatusBadge 
                                      level="success" 
                                      label="Tous les documents OK"
                                      size="sm"
                                    />
                                  )}
                                  {drivers.length === 0 && (
                                    <StatusBadge 
                                      level="warning" 
                                      label="Aucun chauffeur"
                                      size="sm"
                                    />
                                  )}
                                </>
                              );
                              const scheduledInterventions = interventions.filter(i => i.status === 'scheduled').length;

                              return (
                                <>
                                  {urgentInterventions > 0 && (
                                    <StatusBadge 
                                      level="danger" 
                                      label={`${urgentInterventions} urgent${urgentInterventions > 1 ? 's' : ''}`}
                                      size="sm"
                                      pulse
                                    />
                                  )}
                                  {scheduledInterventions > 0 && (
                                    <StatusBadge 
                                      level="warning" 
                                      label={`${scheduledInterventions} planifié${scheduledInterventions > 1 ? 's' : ''}`}
                                      size="sm"
                                    />
                                  )}
                                  {urgentInterventions === 0 && scheduledInterventions === 0 && (
                                    <StatusBadge 
                                      level="success" 
                                      label="Aucune intervention en attente"
                                      size="sm"
                                    />
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </Card>
                    </div>
                  </motion.div>

                  {/* Quick Actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <Card3D>
                      <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl">
                        <h3 className="text-xl mb-4 font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Actions rapides</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                          {[
                            { label: "Ajouter un véhicule", icon: Car, color: "from-blue-500 to-blue-600", action: () => setCurrentView("vehicles") },
                            { label: "Nouveau chauffeur", icon: Users, color: "from-green-500 to-green-600", action: () => setCurrentView("drivers") },
                            { label: "Voir rapports", icon: LayoutDashboard, color: "from-orange-500 to-orange-600", action: () => setCurrentView("statistics") },
                          ].map((action, index) => (
                            <motion.div
                              key={action.label}
                              whileHover={{ scale: 1.05, y: -5 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              <Button
                                variant="outline"
                                className="w-full h-24 flex flex-col items-center justify-center gap-2 shadow-3d-strong hover:glow-effect-strong transition-all"
                                onClick={action.action}
                              >
                                <div className={`p-3 rounded-xl bg-gradient-to-br ${action.color}`}>
                                  <action.icon className="h-5 w-5 text-white" />
                                </div>
                                <span className="text-xs">{action.label}</span>
                              </Button>
                            </motion.div>
                          ))}
                        </div>
                      </Card>
                    </Card3D>
                  </motion.div>

                  {/* Notes Shortcut - Section mise en évidence */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.55 }}
                  >
                    <Card3D>
                      <Card className="p-4 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl hover:shadow-yellow-500/20 transition-all relative overflow-hidden">
                        {/* Background gradient effect */}
                        <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 via-orange-500/10 to-red-500/10 pointer-events-none" />
                        
                        <div className="relative">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-lg shadow-3d-strong">
                                <StickyNote className="h-4 w-4 text-white" />
                              </div>
                              <div>
                                <h3 className="text-base font-medium">Notes partagées</h3>
                                <p className="text-xs text-muted-foreground">{activeNotes.length} notes actives, {urgentNotes.length} urgentes</p>
                              </div>
                            </div>
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                              <Button
                                size="sm"
                                className="shadow-3d-strong hover:glow-effect-strong"
                                onClick={() => setCurrentView("notes")}
                              >
                                Voir tout
                              </Button>
                            </motion.div>
                          </div>

                          {/* Aperçu des notes importantes - Version compacte */}
                          <div className="space-y-2">
                            {activeNotes.length === 0 ? (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                Aucune note active. Cliquez sur "Voir tout" pour en ajouter.
                              </p>
                            ) : (
                              activeNotes
                                .sort((a, b) => {
                                  // Trier par priorité (urgent > high > medium > low)
                                  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
                                  return priorityOrder[a.priority] - priorityOrder[b.priority];
                                })
                                .slice(0, 2)
                                .map((note, index) => {
                                  const createdDate = new Date(note.createdAt);
                                  const timeAgo = getRelativeTime(createdDate);
                                  
                                  return (
                                    <motion.div
                                      key={note.id}
                                      initial={{ opacity: 0, x: -20 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: 0.6 + index * 0.05 }}
                                      whileHover={{ scale: 1.01, x: 3 }}
                                      className="p-2 rounded-lg border bg-card/50 backdrop-blur-sm hover:shadow-3d transition-all cursor-pointer flex items-center justify-between gap-2"
                                      onClick={() => setCurrentView("notes")}
                                    >
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        <div
                                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                            note.priority === "urgent"
                                              ? "bg-red-500 animate-pulse"
                                              : note.priority === "high"
                                              ? "bg-orange-500"
                                              : note.priority === "medium"
                                              ? "bg-yellow-500"
                                              : "bg-blue-500"
                                          }`}
                                        />
                                        <p className="text-sm truncate">{note.title}</p>
                                      </div>
                                      <div className="flex items-center gap-2 flex-shrink-0">
                                        <span className="text-xs text-muted-foreground">{timeAgo}</span>
                                        {note.priority === "urgent" && (
                                          <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-xs py-0 px-1.5">
                                            Urgent
                                          </Badge>
                                        )}
                                      </div>
                                    </motion.div>
                                  );
                                })
                            )}
                          </div>
                        </div>
                      </Card>
                    </Card3D>
                  </motion.div>

                  {/* Recent Activity */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 }}
                    >
                      <Card3D>
                        <Card className="p-6 backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl">
                          <h3 className="text-xl mb-4 font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">Activité récente</h3>
                          <div className="space-y-3">
                            {recentActivities.length > 0 ? (
                              recentActivities.map((activity, index) => (
                                <motion.div
                                  key={activity.id}
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: 0.7 + index * 0.1 }}
                                  className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                                >
                                  <p className="text-sm">{activity.description}</p>
                                  <p className="text-xs text-muted-foreground">{getRelativeTime(activity.timestamp)}</p>
                                </motion.div>
                              ))
                            ) : (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex flex-col items-center justify-center p-8 text-center"
                              >
                                <p className="text-sm text-muted-foreground">Aucune activité récente</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Commencez par ajouter un véhicule ou un chauffeur
                                </p>
                              </motion.div>
                            )}
                          </div>
                        </Card>
                      </Card3D>
                    </motion.div>

                    {/* La section Notifications est maintenant gérée par NotificationsPanel dans le header */}
                  </div>
                </motion.div>
              )}

              {currentView === "vehicles" && (
                <motion.div
                  key="vehicles"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <VehiclesManager userRole={userRole} />
                </motion.div>
              )}

              {currentView === "credits" && (
                <motion.div
                  key="credits"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <CreditsManager />
                </motion.div>
              )}

              {currentView === "drivers" && (
                <motion.div
                  key="drivers"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <DriversManager userRole={userRole} />
                </motion.div>
              )}

              {currentView === "clients" && (
                <motion.div
                  key="clients"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ClientsManager organizationId={organizationId} userRole={userRole} />
                </motion.div>
              )}

              {currentView === "documents" && (
                <motion.div
                  key="documents"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <DocumentsManager />
                </motion.div>
              )}

              {/* QUARTIX */}
              {currentView === "quartix" && (
                <motion.div
                  key="quartix"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="h-[calc(100vh-8rem)]"
                >
                  <QuartixView />
                </motion.div>
              )}

              {/* Géolocalisation */}
              {currentView === "geolocalisation" && (
                <motion.div
                  key="geolocalisation"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <GeolocationManager organizationId={organizationId} />
                </motion.div>
              )}

              {/* Statistiques / Rapports */}
              {currentView === "statistics" && (
                <motion.div
                  key="statistics"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <StatisticsManager />
                </motion.div>
              )}

              {/* Facturation */}
              {currentView === "invoicing" && (
                <motion.div
                  key="invoicing"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <InvoicingManager />
                </motion.div>
              )}

              {currentView === "rapport-tva" && (
                <motion.div
                  key="rapport-tva"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <TvaReport vehicles={vehicles} interventions={interventions} />
                </motion.div>
              )}

              {currentView === "maintenance" && (
                <motion.div
                  key="maintenance"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <MaintenanceManager />
                </motion.div>
              )}

              {currentView === "tarifs" && (
                <motion.div
                  key="tarifs"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <TarifsManager organizationId={organizationId} userRole={userRole} />
                </motion.div>
              )}

              {currentView === "techniciens" && (
                <motion.div
                  key="techniciens"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <TechniciensManager />
                </motion.div>
              )}

              {currentView === "notes" && (
                <motion.div
                  key="notes"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <NotesManager />
                </motion.div>
              )}

              {currentView === "category-editor" && (
                <motion.div
                  key="category-editor"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <CategoryEditor categories={categories} onUpdateCategories={handleUpdateCategories} />
                </motion.div>
              )}

              {currentView === "user-management" && (
                <motion.div
                  key="user-management"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <UserManagement currentUserRole={userRole} currentUserId={userEmail} />
                </motion.div>
              )}


              {currentView === "my-account" && (
                <motion.div
                  key="my-account"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <MyAccount userEmail={userEmail} organizationName={organizationName} />
                </motion.div>
              )}

              {currentView === "organizations" && (
                <motion.div
                  key="organizations"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <OrganizationManagement />
                </motion.div>
              )}

              {currentView === "admin-history" && (
                <motion.div
                  key="admin-history"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <AdminHistory />
                </motion.div>
              )}

              {currentView === "access-control" && (
                <motion.div
                  key="access-control"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <AccessControl />
                </motion.div>
              )}

              {currentView === "notification-settings" && (
                <motion.div
                  key="notification-settings"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <NotificationSettings />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
            </div>
          </div>
        </div>
      )}

      {/* Dialog des Paramètres */}
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      {/* Dialog des véhicules avec CT à renouveler */}
      <Dialog open={ctVehiclesDialogOpen} onOpenChange={setCtVehiclesDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {documentType === "CT" 
                ? (ctVehiclesType === "expired" 
                    ? "Véhicules avec CT expiré" 
                    : "Véhicules avec CT à renouveler")
                : (ctVehiclesType === "expired" 
                    ? "Véhicules avec VP expirée" 
                    : "Véhicules avec VP à renouveler")}
            </DialogTitle>
            <DialogDescription>
              {documentType === "CT"
                ? (ctVehiclesType === "expired"
                    ? "Liste des véhicules dont le contrôle technique est expiré"
                    : "Liste des véhicules dont le contrôle technique expire bientôt")
                : (ctVehiclesType === "expired"
                    ? "Liste des véhicules dont la visite périodique est expirée"
                    : "Liste des véhicules dont la visite périodique expire bientôt")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {(() => {
              const vehiclesList = ctVehiclesType === "expired"
                ? vehicles.filter(v => {
                    if (documentType === "CT") {
                      if (!v.controle_technique) return false;
                      return getExpiryStatus(v.controle_technique, 30) === "danger";
                    } else {
                      if (!v.date_vp) return false;
                      return getExpiryStatus(v.date_vp, 30) === "danger";
                    }
                  })
                : vehicles.filter(v => {
                    if (documentType === "CT") {
                      if (!v.controle_technique) return false;
                      return getExpiryStatus(v.controle_technique, 30) === "warning";
                    } else {
                      if (!v.date_vp) return false;
                      return getExpiryStatus(v.date_vp, 30) === "warning";
                    }
                  });

              if (vehiclesList.length === 0) {
                return (
                  <p className="text-muted-foreground text-center py-4">
                    Aucun véhicule trouvé
                  </p>
                );
              }

              return vehiclesList.map((vehicle) => {
                const ctDate = vehicle.controle_technique 
                  ? new Date(vehicle.controle_technique) 
                  : null;
                const vpDate = vehicle.date_vp 
                  ? new Date(vehicle.date_vp) 
                  : null;
                
                const ctDaysUntilExpiry = ctDate 
                  ? Math.ceil((ctDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                  : null;
                const vpDaysUntilExpiry = vpDate 
                  ? Math.ceil((vpDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                  : null;

                // Afficher seulement le document concerné (CT ou VP)
                const showCT = documentType === "CT" && ctDate;
                const showVP = documentType === "VP" && vpDate;

                return (
                  <Card key={vehicle.id} className="p-4 bg-slate-800/50 border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/20">
                          <Car className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">
                            {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)} {vehicle.couleur && `(${formatTitleCase(vehicle.couleur)})`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {vehicle.immatriculation || "Sans immatriculation"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        {showCT && (
                          <div>
                            <p className="text-sm text-muted-foreground">
                              CT: {formatDateFr(ctDate)}
                            </p>
                            {ctDaysUntilExpiry !== null && (
                              <p className={`text-sm font-semibold ${
                                ctDaysUntilExpiry < 0 
                                  ? "text-red-400" 
                                  : ctDaysUntilExpiry <= 30 
                                  ? "text-orange-400" 
                                  : "text-yellow-400"
                              }`}>
                                {ctDaysUntilExpiry < 0 
                                  ? `Expiré depuis ${Math.abs(ctDaysUntilExpiry)} jour${Math.abs(ctDaysUntilExpiry) > 1 ? 's' : ''}`
                                  : `Expire dans ${ctDaysUntilExpiry} jour${ctDaysUntilExpiry > 1 ? 's' : ''}`
                                }
                              </p>
                            )}
                          </div>
                        )}
                        {showVP && (
                          <div>
                            <p className="text-sm text-muted-foreground">
                              VP: {formatDateFr(vpDate)}
                            </p>
                            {vpDaysUntilExpiry !== null && (
                              <p className={`text-sm font-semibold ${
                                vpDaysUntilExpiry < 0 
                                  ? "text-red-400" 
                                  : vpDaysUntilExpiry <= 30 
                                  ? "text-orange-400" 
                                  : "text-yellow-400"
                              }`}>
                                {vpDaysUntilExpiry < 0 
                                  ? `Expirée depuis ${Math.abs(vpDaysUntilExpiry)} jour${Math.abs(vpDaysUntilExpiry) > 1 ? 's' : ''}`
                                  : `Expire dans ${vpDaysUntilExpiry} jour${vpDaysUntilExpiry > 1 ? 's' : ''}`
                                }
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              });
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog des véhicules avec alerte révision (km) */}
      <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {revisionDialogType === "alert"
                ? "Véhicules en alerte révision (dépassement)"
                : "Véhicules avec révision proche (< 1000 km)"}
            </DialogTitle>
            <DialogDescription>
              {revisionDialogType === "alert"
                ? "Kilométrage actuel supérieur ou égal à la prochaine révision prévue."
                : "Moins de 1000 km avant la prochaine révision."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {(() => {
              const vehiclesList = vehicles.filter(v =>
                revisionDialogType === "alert"
                  ? getRevisionAlertLevel(v) === "danger"
                  : getRevisionAlertLevel(v) === "warning"
              );
              if (vehiclesList.length === 0) {
                return (
                  <p className="text-muted-foreground text-center py-4">Aucun véhicule trouvé</p>
                );
              }
              return vehiclesList.map((vehicle) => {
                const kmActuel = Number(vehicle.kmActuel ?? vehicle.km_actuel ?? 0);
                const kmProchaine = getKmProchaineRevision(vehicle);
                const kmRestants = getKmRestantsRevision(vehicle);
                return (
                  <Card key={vehicle.id} className="p-4 bg-slate-800/50 border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-amber-500/20">
                          <Wrench className="h-5 w-5 text-amber-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">
                            {formatTitleCase(vehicle.marque)} {formatTitleCase(vehicle.modele)}
                            {vehicle.couleur && ` (${formatTitleCase(vehicle.couleur)})`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {vehicle.immatriculation || "Sans immatriculation"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="text-sm text-muted-foreground">
                          KM actuel : {formatKilometrage(kmActuel)}
                        </p>
                        {kmProchaine != null && (
                          <p className="text-sm font-semibold text-amber-400">
                            Révision à {formatKilometrage(kmProchaine)} km
                            {kmRestants != null && (
                              kmRestants >= 0
                                ? ` (dans ${formatKilometrage(kmRestants)} km)`
                                : ` (dépassé de ${formatKilometrage(-kmRestants)} km)`
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              });
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog des chauffeurs avec documents à renouveler */}
      <Dialog open={driversDialogOpen} onOpenChange={setDriversDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {(() => {
                const docLabels = {
                  visite_medicale: "Visite médicale",
                  visite_sistel: "Visite SISTEL",
                  fco: "FCO",
                  carte_pro: "Carte PRO"
                };
                return driversStatusType === "expired"
                  ? `Chauffeurs avec ${docLabels[driversDocumentType]} expirée${driversDocumentType === "carte_pro" ? "" : "e"}`
                  : `Chauffeurs avec ${docLabels[driversDocumentType]} à renouveler`;
              })()}
            </DialogTitle>
            <DialogDescription>
              {(() => {
                const docLabels = {
                  visite_medicale: "visite médicale",
                  visite_sistel: "visite SISTEL",
                  fco: "FCO",
                  carte_pro: "carte PRO"
                };
                return driversStatusType === "expired"
                  ? `Liste des chauffeurs dont la ${docLabels[driversDocumentType]} est expirée${driversDocumentType === "carte_pro" ? "" : "e"}`
                  : `Liste des chauffeurs dont la ${docLabels[driversDocumentType]} expire bientôt`;
              })()}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {(() => {
              const driversList = drivers.filter(d => {
                let dateField: string | undefined;
                switch (driversDocumentType) {
                  case "visite_medicale":
                    dateField = d.visite_medicale;
                    break;
                  case "visite_sistel":
                    dateField = d.visite_sistel;
                    break;
                  case "fco":
                    dateField = d.fco_date;
                    break;
                  case "carte_pro":
                    dateField = d.carte_pro_validite;
                    break;
                }
                
                if (!dateField) return false;
                const status = getExpiryStatus(dateField, 30);
                return driversStatusType === "expired" 
                  ? status === "danger"
                  : status === "warning";
              });

              if (driversList.length === 0) {
                return (
                  <p className="text-muted-foreground text-center py-4">
                    Aucun chauffeur trouvé
                  </p>
                );
              }

              return driversList.map((driver) => {
                let dateField: string | undefined;
                let fieldLabel: string;
                switch (driversDocumentType) {
                  case "visite_medicale":
                    dateField = driver.visite_medicale;
                    fieldLabel = "Visite médicale";
                    break;
                  case "visite_sistel":
                    dateField = driver.visite_sistel;
                    fieldLabel = "Visite SISTEL";
                    break;
                  case "fco":
                    dateField = driver.fco_date;
                    fieldLabel = "FCO";
                    break;
                  case "carte_pro":
                    dateField = driver.carte_pro_validite;
                    fieldLabel = "Carte PRO";
                    break;
                  default:
                    dateField = undefined;
                    fieldLabel = "";
                }

                const docDate = dateField ? new Date(dateField) : null;
                const daysUntilExpiry = docDate 
                  ? Math.ceil((docDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                  : null;

                return (
                  <Card key={driver.id} className="p-4 bg-slate-800/50 border-white/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/20">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">
                            {formatTitleCase(driver.prenom)} {formatNomFamille(driver.nom)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {driver.email || driver.tel || "Pas de contact"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {docDate && (
                          <>
                            <p className="text-sm text-muted-foreground">
                              {fieldLabel}: {formatDateFr(docDate)}
                            </p>
                            {daysUntilExpiry !== null && (
                              <p className={`text-sm font-semibold ${
                                daysUntilExpiry < 0 
                                  ? "text-red-400" 
                                  : daysUntilExpiry <= 30 
                                  ? "text-orange-400" 
                                  : "text-yellow-400"
                              }`}>
                                {daysUntilExpiry < 0 
                                  ? `Expirée depuis ${Math.abs(daysUntilExpiry)} jour${Math.abs(daysUntilExpiry) > 1 ? 's' : ''}`
                                  : `Expire dans ${daysUntilExpiry} jour${daysUntilExpiry > 1 ? 's' : ''}`
                                }
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              });
            })()}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}