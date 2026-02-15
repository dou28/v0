import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../lib/supabase";
import { motion } from "motion/react";
import { Card } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { 
  Calendar, 
  Gauge, 
  ChevronLeft, 
  ChevronRight, 
  List, 
  Columns, 
  User, 
  Shield,
  X,
  Save,
  Undo2,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../ui/utils";
import { RecurrencesList } from "./RecurrencesList";
import { ViviersList } from "./ViviersList";
import { AddVivierModal } from "./AddVivierModal";
import { AddDriverModal } from "./AddDriverModal";
import { PlanningCalendar } from "./PlanningCalendar";
import { VehicleUsageForm } from "./VehicleUsageForm";
import { ClientDetailsDrawer } from "./ClientDetailsDrawer";
import { PlanningSidebar } from "./PlanningSidebar";
import { DisplaySettingsModal } from "./DisplaySettingsModal";
import { RecoverDeletedEvents } from "./RecoverDeletedEvents";
import { PlanningDispatchProps, PlanningRecurrence, PlanningCourse, Driver, Vivier, PlanningColumn } from "./types";
import { formatNomFamille, formatTitleCase } from "@/utils/formatters";

type ViewMode = "columns" | "list";
type DateView = "today" | "week" | "month";

export function PlanningDispatch({ organizationId, userRole, userId }: PlanningDispatchProps) {
  const [recurrences, setRecurrences] = useState<PlanningRecurrence[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [viviers, setViviers] = useState<Vivier[]>([]);
  const [selectedRecurrence, setSelectedRecurrence] = useState<PlanningRecurrence | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<PlanningCourse | null>(null);
  const [isKmFormOpen, setIsKmFormOpen] = useState(false);
  const [isClientDrawerOpen, setIsClientDrawerOpen] = useState(false);
  const [currentDriverId, setCurrentDriverId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isAddDriverModalOpen, setIsAddDriverModalOpen] = useState(false);
  const [isAddVivierModalOpen, setIsAddVivierModalOpen] = useState(false);
  
  // États pour la mise en page
  const [viewMode, setViewMode] = useState<ViewMode>("columns");
  const [dateView, setDateView] = useState<DateView>("week");
  const [currentDate, setCurrentDate] = useState(new Date());

  // États pour la sidebar et les paramètres d'affichage
  const [selectedDriverIds, setSelectedDriverIds] = useState<Set<string>>(new Set());
  const [selectedVivierIds, setSelectedVivierIds] = useState<Set<string>>(new Set());
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState(false);
  const [displaySettings, setDisplaySettings] = useState({
    timeStart: 4,
    timeEnd: 21,
    timeStep: 15,
    columnWidth: 200, // Largeur des colonnes chauffeurs en pixels
  });

  // États pour le système de sauvegarde/undo
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingEvents, setPendingEvents] = useState<Array<{
    type: 'create' | 'update' | 'delete';
    eventId?: string;
    courseData?: any;
    originalData?: any;
  }>>([]);
  const [undoHistory, setUndoHistory] = useState<Array<{
    action: string;
    data: any;
    timestamp: Date;
  }>>([]);
  const [deletedEvents, setDeletedEvents] = useState<PlanningCourse[]>([]);
  const [isRecoverModalOpen, setIsRecoverModalOpen] = useState(false);

  // Vérifier si l'utilisateur est chauffeur
  const isDriver = userRole === "chauffeur" || userRole === "driver";

  // Le planning prend maintenant 100% de la hauteur disponible sous le Header
  // Plus besoin de gérer overflow sur body car c'est géré par Dashboard.tsx

  // Charger les récurrences
  useEffect(() => {
    if (!organizationId) return;

    const loadRecurrences = async () => {
      try {
        const { data, error } = await supabase
          .from("planning_recurrences")
          .select("*")
          .eq("organization_id", organizationId)
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (error) {
          if (error.code === "42P01") {
            console.warn("Table planning_recurrences n'existe pas encore");
            setRecurrences([]);
            return;
          }
          throw error;
        }

        setRecurrences(data || []);
      } catch (error: any) {
        console.error("Erreur chargement récurrences:", error);
        toast.error("Erreur lors du chargement des récurrences");
      }
    };

    loadRecurrences();
  }, [organizationId]);

  // Charger les chauffeurs depuis organization_members avec rôle 'chauffeur' ou 'driver'
  // Si aucun trouvé, essayer depuis la table drivers
  useEffect(() => {
    if (!organizationId) return;

    const loadDrivers = async () => {
      try {
        setLoading(true);
        console.log('🔍 Chargement des chauffeurs pour organizationId:', organizationId);
        
        // Méthode 1 : Essayer depuis organization_members avec rôle 'chauffeur' ou 'driver'
        let membersQuery = supabase
          .from("organization_members")
          .select(`
            user_id,
            role,
            user:user_profiles (
              id,
              email,
              name
            )
          `)
          .eq("organization_id", organizationId)
          .in("role", ["chauffeur", "driver"]);
        
        // Si l'utilisateur est chauffeur, filtrer uniquement son profil
        if (isDriver && userId) {
          membersQuery = membersQuery.eq("user_id", userId);
        }
        
        const { data: membersData, error: membersError } = await membersQuery;

        if (!membersError && membersData && membersData.length > 0) {
          console.log('✅ Chauffeurs trouvés dans organization_members:', membersData.length);
          
          // Formater les données depuis organization_members
          const formattedDrivers = membersData
            .filter(member => member.user) // Filtrer les membres sans profil utilisateur
            .map((member, index) => {
              const user = member.user as any;
              const nameParts = user?.name?.split(' ') || [];
              const prenom = nameParts[0] || '';
              const nom = nameParts.slice(1).join(' ') || '';
              
              return {
                id: member.user_id,
                email: user?.email || '',
                nom: nom || 'CHAUFFEUR',
                prenom: prenom || user?.email?.split('@')[0] || 'Chauffeur',
                color: `hsl(${(index * 137.5) % 360}, 70%, 60%)`,
              };
            });

          setDrivers(formattedDrivers);
          
          // Si l'utilisateur est chauffeur, définir son ID
          if (isDriver && userId && formattedDrivers.length > 0) {
            const currentDriver = formattedDrivers.find(d => d.id === userId);
            if (currentDriver) {
              setCurrentDriverId(currentDriver.id);
            }
          }
          
          console.log(`✅ ${formattedDrivers.length} chauffeur(s) chargé(s) depuis organization_members`);
          setLoading(false);
          return;
        }

        // Méthode 2 : Fallback vers la table drivers
        console.warn("Aucun chauffeur dans organization_members, tentative depuis table drivers...");
        try {
          let driversQuery = supabase.from("drivers").select("*");
          
          if (organizationId) {
            driversQuery = driversQuery.eq("organization_id", organizationId);
          }
          
          if (isDriver && userId) {
            // Pour les chauffeurs, on essaie de matcher par user_id si la colonne existe
            driversQuery = driversQuery.eq("id", userId);
          }
          
          driversQuery = driversQuery.order("nom", { ascending: true });
          
          const { data: driversData, error: driversError } = await driversQuery;
          
          if (driversError) {
            console.error("Erreur fallback drivers:", driversError);
            // Si même drivers échoue, créer au moins un chauffeur de test pour voir la structure
            console.warn("Aucun chauffeur trouvé. Le planning sera vide jusqu'à ce que des chauffeurs soient ajoutés.");
            setDrivers([]);
            setLoading(false);
            return;
          }
          
          if (driversData && driversData.length > 0) {
            console.log('✅ Chauffeurs trouvés dans table drivers:', driversData.length);
            
            const formattedDrivers = driversData.map((driver, index) => ({
              id: driver.id,
              email: driver.email || `${driver.prenom || ''}.${driver.nom || ''}@example.com`,
              nom: driver.nom || '',
              prenom: driver.prenom || '',
              color: `hsl(${(index * 137.5) % 360}, 70%, 60%)`,
            }));
            
            setDrivers(formattedDrivers);
            if (isDriver && formattedDrivers.length > 0) {
              setCurrentDriverId(formattedDrivers[0].id);
            }
            console.log(`✅ ${formattedDrivers.length} chauffeur(s) chargé(s) depuis drivers`);
            setLoading(false);
            return;
          }
          
          // Aucun chauffeur trouvé nulle part
          console.warn("⚠️ Aucun chauffeur trouvé. Vérifiez que des utilisateurs ont le rôle 'chauffeur' dans organization_members ou que la table drivers contient des données.");
          setDrivers([]);
        } catch (fallbackError) {
          console.error("Erreur fallback:", fallbackError);
          setDrivers([]);
        }
      } catch (error: any) {
        console.error("Erreur chargement chauffeurs:", error);
        toast.error("Erreur lors du chargement des chauffeurs");
        setDrivers([]);
      } finally {
        setLoading(false);
      }
    };

    loadDrivers();
  }, [organizationId, userId, isDriver, refreshTrigger]);

  const handleRecurrenceSelect = (recurrence: PlanningRecurrence) => {
    setSelectedRecurrence(recurrence);
  };

  const handleCourseClick = (course: PlanningCourse) => {
    setSelectedCourse(course);
    setIsClientDrawerOpen(true);
  };

  const handleCourseContextMenu = (e: React.MouseEvent, course: PlanningCourse) => {
    // Le menu contextuel est géré directement dans PlanningCalendar
    // Cette fonction est juste pour la compatibilité avec l'interface
  };

  // Gérer la récupération d'un événement supprimé
  const handleRecoverEvent = (eventId: string) => {
    const eventToRecover = deletedEvents.find(e => e.id === eventId);
    if (!eventToRecover) return;

    // Retirer de deletedEvents
    setDeletedEvents(prev => prev.filter(e => e.id !== eventId));
    
    // Retirer de pendingEvents si c'était une suppression en attente
    setPendingEvents(prev => prev.filter(e => !(e.type === 'delete' && e.eventId === eventId)));
    
    // Rafraîchir l'affichage
    setRefreshTrigger(prev => prev + 1);
    toast.success("Événement récupéré");
  };

  // Supprimer définitivement un événement
  const handleDeletePermanently = async (eventId: string) => {
    try {
      // Supprimer définitivement de la base
      const { error } = await supabase
        .from("planning_courses")
        .delete()
        .eq("id", eventId);

      if (error) throw error;

      // Retirer de deletedEvents
      setDeletedEvents(prev => prev.filter(e => e.id !== eventId));
      setRefreshTrigger(prev => prev + 1);
      toast.success("Événement supprimé définitivement");
    } catch (error: any) {
      console.error("Erreur suppression définitive:", error);
      toast.error("Erreur lors de la suppression définitive");
    }
  };

  // Gestionnaire de drop : Créer une COPIE (mission) sans supprimer la récurrence
  const handleDropRecurrence = (recurrenceId: string, driverId: string, date: Date) => {
    try {
      const recurrence = recurrences.find((r) => r.id === recurrenceId);
      if (!recurrence) return;

      // Extraire l'heure de la date (si elle a été calculée lors du drop)
      const scheduledTime = date.getHours() >= 7 && date.getHours() <= 20
        ? `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
        : recurrence.scheduled_time || "12:00";

      const courseData: any = {
        recurrence_id: recurrenceId,
        driver_id: driverId,
        scheduled_date: date.toISOString().split("T")[0],
        client_id: recurrence.client_id,
        pickup_address: recurrence.pickup_address,
        dropoff_address: recurrence.dropoff_address,
        scheduled_time: scheduledTime,
        status: "planned",
      };

      if (organizationId) {
        courseData.organization_id = organizationId;
      }

      // IMPORTANT : Créer une COPIE temporaire en mémoire (pas en base)
      // La récurrence reste dans la liste de gauche
      const tempEventId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Ajouter à l'historique undo
      const action = {
        action: 'create_course',
        data: { ...courseData, id: tempEventId },
        timestamp: new Date(),
      };
      
      setUndoHistory(prev => [action, ...prev].slice(0, 5)); // Garder seulement 5 actions
      
      // Ajouter aux événements en attente
      setPendingEvents(prev => [...prev, {
        type: 'create',
        eventId: tempEventId,
        courseData: { ...courseData, id: tempEventId },
      }]);
      
      // Marquer comme modifié
      setHasUnsavedChanges(true);
      
      // Rafraîchir l'affichage avec les événements en attente
      setRefreshTrigger((prev) => prev + 1);
      
      toast.success("Mission créée (non sauvegardée) - Cliquez sur 'Enregistrer' pour valider");
    } catch (error: any) {
      console.error("Erreur création course:", error);
      toast.error("Erreur lors de la création de la mission");
    }
  };

  // Sauvegarder toutes les modifications en attente
  const handleSaveChanges = async () => {
    if (!organizationId || pendingEvents.length === 0) {
      toast.info("Aucune modification à sauvegarder");
      return;
    }

    try {
      // Sauvegarder tous les événements en attente dans planning_courses (ou planning_events si existe)
      for (const event of pendingEvents) {
        if (event.type === 'create' && event.courseData) {
          const { error } = await supabase
            .from("planning_courses")
            .insert(event.courseData);

          if (error) {
            if (error.message?.includes("organization_id") || error.code === "42703") {
              // Retry sans organization_id
              const { organization_id, ...dataWithoutOrg } = event.courseData;
              const { error: retryError } = await supabase
                .from("planning_courses")
                .insert(dataWithoutOrg);
              
              if (retryError) throw retryError;
            } else {
              throw error;
            }
          }
        } else if (event.type === 'update' && event.eventId && event.courseData) {
          const { error } = await supabase
            .from("planning_courses")
            .update(event.courseData)
            .eq("id", event.eventId);
          
          if (error) throw error;
        } else if (event.type === 'delete' && event.eventId) {
          const { error } = await supabase
            .from("planning_courses")
            .delete()
            .eq("id", event.eventId);
          
          if (error) throw error;
        }
      }

      // Réinitialiser les états
      setPendingEvents([]);
      setHasUnsavedChanges(false);
      setUndoHistory([]);
      
      toast.success("Modifications sauvegardées avec succès");
      setRefreshTrigger((prev) => prev + 1);
    } catch (error: any) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  // Annuler la dernière action (Undo)
  const handleUndo = () => {
    if (undoHistory.length === 0) {
      toast.info("Aucune action à annuler");
      return;
    }

    const lastAction = undoHistory[0];
    
    // Retirer le dernier événement en attente
    if (lastAction.action === 'create_course') {
      setPendingEvents(prev => prev.filter((_, index) => index !== 0));
    } else if (lastAction.action === 'update_course') {
      // Restaurer les données originales
      setPendingEvents(prev => prev.map((event, index) => 
        index === 0 && event.type === 'update' 
          ? { ...event, courseData: lastAction.data.originalData }
          : event
      ));
    } else if (lastAction.action === 'delete_course') {
      // Restaurer la suppression
      setPendingEvents(prev => prev.filter((_, index) => index !== 0));
    }

    // Retirer de l'historique
    setUndoHistory(prev => prev.slice(1));
    
    // Vérifier s'il reste des modifications
    if (undoHistory.length <= 1) {
      setHasUnsavedChanges(false);
    }
    
    setRefreshTrigger((prev) => prev + 1);
    toast.success("Dernière action annulée");
  };

  // Raccourci clavier Ctrl+Z pour Undo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undoHistory]);

  // Initialiser la sélection de tous les chauffeurs au chargement
  useEffect(() => {
    if (drivers.length > 0 && selectedDriverIds.size === 0) {
      setSelectedDriverIds(new Set(drivers.map(d => d.id)));
    }
  }, [drivers]);

  // Toggle sélection d'un chauffeur
  const handleDriverToggle = (driverId: string) => {
    setSelectedDriverIds(prev => {
      const next = new Set(prev);
      if (next.has(driverId)) {
        next.delete(driverId);
      } else {
        next.add(driverId);
      }
      return next;
    });
  };

  // Toggle sélection d'un vivier
  const handleVivierToggle = (vivierId: string) => {
    setSelectedVivierIds(prev => {
      const next = new Set(prev);
      if (next.has(vivierId)) {
        next.delete(vivierId);
      } else {
        next.add(vivierId);
      }
      return next;
    });
  };

  // Charger les viviers depuis les récurrences ou planning_categories
  useEffect(() => {
    if (!organizationId || recurrences.length === 0) {
      // Viviers par défaut si aucune récurrence
      const defaultViviers: Vivier[] = [
        { id: "taxi", name: "TAXI", color: "#fef3c7", icon: "🚕", category: "taxi" },
        { id: "dame", name: "DAME", color: "#d1fae5", icon: "👵", category: "dame" },
        { id: "scolaire", name: "Scolaire", color: "#fce7f3", icon: "🏫", category: "scolaire" },
      ];
      setViviers(defaultViviers);
      // Sélectionner tous les viviers par défaut
      setSelectedVivierIds(new Set(defaultViviers.map(v => v.id)));
      return;
    }

    // Extraire les viviers uniques depuis les récurrences
    const vivierMap = new Map<string, Vivier>();
    
    // Couleurs exactes ClicRDV 2010 (Flat design)
    const categoryColors: Record<string, string> = {
      "taxi": "#FFFD9C",      // Jaune ClicRDV
      "dame": "#C1FFC1",      // Vert ClicRDV
      "scolaire": "#FFE4E1",  // Rose ClicRDV (si nécessaire)
      "general": "#EBF5FF",   // Bleu clair ClicRDV
    };

    const categoryIcons: Record<string, string> = {
      "taxi": "🚕",
      "dame": "👵",
      "scolaire": "🏫",
      "general": "📋",
    };

    recurrences.forEach(recurrence => {
      const category = (recurrence.category || recurrence.type || "general").toLowerCase();
      if (!vivierMap.has(category)) {
        vivierMap.set(category, {
          id: category,
          name: category.charAt(0).toUpperCase() + category.slice(1),
          color: categoryColors[category] || "#f3f4f6",
          icon: categoryIcons[category] || "📦",
          category: category,
        });
      }
    });

    const extractedViviers = Array.from(vivierMap.values());
    setViviers(extractedViviers);
    
    // Sélectionner tous les viviers par défaut
    if (selectedVivierIds.size === 0) {
      setSelectedVivierIds(new Set(extractedViviers.map(v => v.id)));
    }
  }, [recurrences, organizationId]);

  // Créer la liste unifiée de colonnes (chauffeurs + viviers)
  const unifiedColumns = useMemo<PlanningColumn[]>(() => {
    const columns: PlanningColumn[] = [];
    
    // Ajouter les viviers sélectionnés
    viviers
      .filter(v => selectedVivierIds.has(v.id))
      .forEach(vivier => {
        columns.push({
          id: `vivier-${vivier.id}`,
          type: "vivier",
          name: vivier.name,
          color: vivier.color || "#f3f4f6",
          icon: vivier.icon,
          category: vivier.category,
        });
      });
    
    // Ajouter les chauffeurs sélectionnés
    drivers
      .filter(d => selectedDriverIds.has(d.id))
      .forEach(driver => {
        columns.push({
          id: `driver-${driver.id}`,
          type: "driver",
          name: driver.prenom && driver.nom ? `${driver.prenom} ${driver.nom}` : driver.email?.split("@")[0] || "Chauffeur",
          color: "#EBF5FF", // Bleu clair ClicRDV exact
          email: driver.email,
          nom: driver.nom,
          prenom: driver.prenom,
          vehicule: driver.vehicule,
        });
      });
    
    return columns;
  }, [drivers, viviers, selectedDriverIds, selectedVivierIds]);

  // Filtrer les chauffeurs selon la sélection (pour compatibilité avec anciens composants)
  const visibleDrivers = drivers.filter(d => selectedDriverIds.has(d.id));

  // Navigation des dates
  const navigateDate = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate);
    if (dateView === "today") {
      newDate.setDate(newDate.getDate() + (direction === "next" ? 1 : -1));
    } else if (dateView === "week") {
      newDate.setDate(newDate.getDate() + (direction === "next" ? 7 : -7));
    } else if (dateView === "month") {
      newDate.setMonth(newDate.getMonth() + (direction === "next" ? 1 : -1));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  return (
    <div className="w-full h-full bg-white flex flex-col overflow-x-hidden overflow-y-auto" style={{ fontFamily: 'Arial, sans-serif', fontSize: '13px', WebkitOverflowScrolling: 'touch' }}>
      {/* Header - Style ClicRDV 2010 (Bleu clair) */}
      <div 
        className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b"
        style={{
          backgroundColor: '#EBF5FF', // Bleu clair ClicRDV
          borderBottom: '1px solid #e0e0e0',
          padding: '12px 48px',
        }}
      >
        {/* Gauche : Titre */}
        <div className="flex items-center gap-4">
          <div
            style={{
              padding: '8px',
              backgroundColor: '#0A68F1', // Bleu ClicRDV
              borderRadius: '0',
            }}
          >
            <Calendar className="h-5 w-5" style={{ color: '#ffffff' }} />
          </div>
          <div>
            <h1 style={{ fontSize: '21px', fontWeight: 'bold', color: '#000000', fontFamily: 'Arial, sans-serif', margin: 0 }}>
              Planning & Dispatch
            </h1>
            <p style={{ fontSize: '13px', color: '#666666', fontFamily: 'Arial, sans-serif', margin: '4px 0 0 0' }}>
              {isDriver ? "Mon planning personnel" : "Gestion des plannings"}
            </p>
          </div>
        </div>

        {/* Centre : Sélecteur de Date - Style ClicRDV 2010 */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigateDate("prev")}
            style={{
              padding: '6px 12px',
              fontSize: '13px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff',
              color: '#000000',
              cursor: 'pointer',
              fontFamily: 'Arial, sans-serif',
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          
          <div className="flex gap-2">
            <button
              onClick={() => setDateView("today")}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: dateView === "today" ? '#0A68F1' : '#ffffff',
                color: dateView === "today" ? '#ffffff' : '#000000',
                cursor: 'pointer',
                fontFamily: 'Arial, sans-serif',
              }}
              onMouseEnter={(e) => {
                if (dateView !== "today") e.currentTarget.style.backgroundColor = '#f5f5f5';
              }}
              onMouseLeave={(e) => {
                if (dateView !== "today") e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              Aujourd'hui
            </button>
            <button
              onClick={() => setDateView("week")}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: dateView === "week" ? '#0A68F1' : '#ffffff',
                color: dateView === "week" ? '#ffffff' : '#000000',
                cursor: 'pointer',
                fontFamily: 'Arial, sans-serif',
              }}
              onMouseEnter={(e) => {
                if (dateView !== "week") e.currentTarget.style.backgroundColor = '#f5f5f5';
              }}
              onMouseLeave={(e) => {
                if (dateView !== "week") e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              Semaine
            </button>
            <button
              onClick={() => setDateView("month")}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: dateView === "month" ? '#0A68F1' : '#ffffff',
                color: dateView === "month" ? '#ffffff' : '#000000',
                cursor: 'pointer',
                fontFamily: 'Arial, sans-serif',
              }}
              onMouseEnter={(e) => {
                if (dateView !== "month") e.currentTarget.style.backgroundColor = '#f5f5f5';
              }}
              onMouseLeave={(e) => {
                if (dateView !== "month") e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              Mois
            </button>
          </div>

          <button
            onClick={() => navigateDate("next")}
            style={{
              padding: '6px 12px',
              fontSize: '13px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff',
              color: '#000000',
              cursor: 'pointer',
              fontFamily: 'Arial, sans-serif',
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Droite : Actions et Indicateur - Style ClicRDV 2010 */}
        <div className="flex items-center gap-3">
          {/* Indicateur de Mode */}
          <div
            style={{
              padding: '4px 8px',
              fontSize: '11px',
              border: '1px solid #e0e0e0',
              backgroundColor: '#ffffff',
              color: '#000000',
              fontFamily: 'Arial, sans-serif',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            {isDriver ? (
              <>
                <User className="h-3 w-3" />
                Chauffeur
              </>
            ) : (
              <>
                <Shield className="h-3 w-3" />
                Régulateur
              </>
            )}
          </div>

          {/* Bouton Récupérer événements supprimés (Régulateur uniquement) */}
          {!isDriver && deletedEvents.length > 0 && (
            <button
              onClick={() => setIsRecoverModalOpen(true)}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: '#ffffff',
                color: '#000000',
                cursor: 'pointer',
                fontFamily: 'Arial, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
              title="Récupérer les événements supprimés"
            >
              <RotateCcw className="h-4 w-4" />
              Récupérer ({deletedEvents.length})
            </button>
          )}

          {/* Bouton Vue Liste/Colonnes (Régulateur uniquement) */}
          {!isDriver && (
            <div className="flex items-center gap-1" style={{ border: '1px solid #e0e0e0', padding: '2px' }}>
              <button
                onClick={() => setViewMode("columns")}
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  border: 'none',
                  backgroundColor: viewMode === "columns" ? '#0A68F1' : '#ffffff',
                  color: viewMode === "columns" ? '#ffffff' : '#000000',
                  cursor: 'pointer',
                  fontFamily: 'Arial, sans-serif',
                }}
                onMouseEnter={(e) => {
                  if (viewMode !== "columns") e.currentTarget.style.backgroundColor = '#f5f5f5';
                }}
                onMouseLeave={(e) => {
                  if (viewMode !== "columns") e.currentTarget.style.backgroundColor = '#ffffff';
                }}
              >
                <Columns className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  border: 'none',
                  backgroundColor: viewMode === "list" ? '#0A68F1' : '#ffffff',
                  color: viewMode === "list" ? '#ffffff' : '#000000',
                  cursor: 'pointer',
                  fontFamily: 'Arial, sans-serif',
                }}
                onMouseEnter={(e) => {
                  if (viewMode !== "list") e.currentTarget.style.backgroundColor = '#f5f5f5';
                }}
                onMouseLeave={(e) => {
                  if (viewMode !== "list") e.currentTarget.style.backgroundColor = '#ffffff';
                }}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Bouton Undo (Régulateur uniquement) */}
          {!isDriver && (
            <button
              onClick={handleUndo}
              disabled={undoHistory.length === 0}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: undoHistory.length === 0 ? '#f5f5f5' : '#ffffff',
                color: undoHistory.length === 0 ? '#999999' : '#000000',
                cursor: undoHistory.length === 0 ? 'not-allowed' : 'pointer',
                fontFamily: 'Arial, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (undoHistory.length > 0) e.currentTarget.style.backgroundColor = '#f5f5f5';
              }}
              onMouseLeave={(e) => {
                if (undoHistory.length > 0) e.currentTarget.style.backgroundColor = '#ffffff';
              }}
              title="Annuler la dernière action (Ctrl+Z)"
            >
              <Undo2 className="h-4 w-4" />
              Annuler
            </button>
          )}

          {/* Bouton Sauvegarder (Régulateur uniquement) */}
          {!isDriver && (
            <button
              onClick={handleSaveChanges}
              disabled={!hasUnsavedChanges}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #e0e0e0',
                backgroundColor: hasUnsavedChanges ? '#118A14' : '#f5f5f5',
                color: hasUnsavedChanges ? '#ffffff' : '#999999',
                cursor: hasUnsavedChanges ? 'pointer' : 'not-allowed',
                fontFamily: 'Arial, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (hasUnsavedChanges) e.currentTarget.style.backgroundColor = '#0d6e0f';
              }}
              onMouseLeave={(e) => {
                if (hasUnsavedChanges) e.currentTarget.style.backgroundColor = '#118A14';
              }}
              title={`${pendingEvents.length} modification(s) en attente`}
            >
              <Save className="h-4 w-4" />
              {hasUnsavedChanges 
                ? `Enregistrer (${pendingEvents.length})` 
                : "Aucune modification"}
            </button>
          )}

          {/* Bouton Mise à jour KM (Chauffeur uniquement) */}
          {isDriver && (
            <button
              onClick={() => setIsKmFormOpen(true)}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                border: '1px solid #0A68F1',
                backgroundColor: '#0A68F1',
                color: '#ffffff',
                cursor: 'pointer',
                fontFamily: 'Arial, sans-serif',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0052a3'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0A68F1'}
            >
              <Gauge className="h-4 w-4" />
              Kilométrage
            </button>
          )}
        </div>
      </div>

      {/* Contenu Principal : Layout Horizontal avec Sidebar + Planning - Style ClicRDV 2010 */}
      <div className="flex-1 flex flex-row overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        {/* Sidebar Gauche (DatePicker + MES AGENDAS + VIVIERS) - Style ClicRDV 2010 */}
        <div
          style={{
            width: '220px',
            backgroundColor: '#ffffff',
            borderRight: '1px solid #e0e0e0',
            overflowY: 'auto',
            flexShrink: 0,
          }}
        >
          <PlanningSidebar
            currentDate={currentDate}
            onDateChange={setCurrentDate}
            drivers={drivers}
            viviers={viviers}
            selectedDriverIds={selectedDriverIds}
            selectedVivierIds={selectedVivierIds}
            onDriverToggle={handleDriverToggle}
            onVivierToggle={handleVivierToggle}
            onDisplaySettingsClick={() => setIsDisplaySettingsOpen(true)}
          />
        </div>

        {/* Zone Planning Unifié (chauffeurs + viviers comme colonnes) - Style ClicRDV 2010 */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden min-w-0" style={{ backgroundColor: '#ffffff' }}>
          <PlanningCalendar
            columns={unifiedColumns}
            drivers={visibleDrivers}
            recurrences={recurrences}
            isDriver={isDriver}
            currentDriverId={currentDriverId}
            onDropRecurrence={handleDropRecurrence}
            onCourseClick={handleCourseClick}
            onCourseContextMenu={handleCourseContextMenu}
            onKmButtonClick={(driverId) => {
              setCurrentDriverId(driverId);
              setIsKmFormOpen(true);
            }}
            organizationId={organizationId}
            loading={loading}
            refreshTrigger={refreshTrigger}
            viewMode={viewMode}
            dateView={dateView}
            currentDate={currentDate}
            onAddDriverClick={() => setIsAddDriverModalOpen(true)}
            pendingEvents={pendingEvents}
            displaySettings={displaySettings}
          />
        </div>
      </div>

      {/* Modale Paramètres d'affichage */}
      <DisplaySettingsModal
        open={isDisplaySettingsOpen}
        onClose={() => setIsDisplaySettingsOpen(false)}
        timeStart={displaySettings.timeStart}
        timeEnd={displaySettings.timeEnd}
        timeStep={displaySettings.timeStep}
        columnWidth={displaySettings.columnWidth}
        onSave={(settings) => setDisplaySettings(settings)}
      />

      {/* Modale Ajouter Chauffeur */}
      <AddDriverModal
        open={isAddDriverModalOpen}
        onClose={() => setIsAddDriverModalOpen(false)}
        organizationId={organizationId}
        onDriverAdded={() => {
          // Recharger les chauffeurs après ajout
          setRefreshTrigger((prev) => prev + 1);
        }}
      />

      {/* Modale Ajouter Vivier */}
      <AddVivierModal
        open={isAddVivierModalOpen}
        onClose={() => setIsAddVivierModalOpen(false)}
        onVivierAdded={(vivier) => {
          // Note: Pour l'instant, on affiche juste un message
          // Dans une version future, on pourrait sauvegarder les viviers dans une table séparée
          toast.success(`Vivier "${vivier.name}" créé. Créez des récurrences avec cette catégorie pour les voir apparaître.`);
        }}
      />

      {/* Formulaire Mise à jour KM (Chauffeur) */}
      {isKmFormOpen && (
        <VehicleUsageForm
          open={isKmFormOpen}
          onClose={() => setIsKmFormOpen(false)}
          organizationId={organizationId}
          driverId={currentDriverId}
        />
      )}

      {/* Drawer Détails Client (Slide-over à droite) */}
      <ClientDetailsDrawer
        open={isClientDrawerOpen}
        onClose={() => {
          setIsClientDrawerOpen(false);
          setSelectedCourse(null);
        }}
        course={selectedCourse}
        organizationId={organizationId}
      />

      {/* Modale Récupérer événements supprimés */}
      <RecoverDeletedEvents
        open={isRecoverModalOpen}
        onClose={() => setIsRecoverModalOpen(false)}
        deletedEvents={deletedEvents}
        onRecover={handleRecoverEvent}
        onDeletePermanently={handleDeletePermanently}
        organizationId={organizationId}
      />
    </div>
  );
}
