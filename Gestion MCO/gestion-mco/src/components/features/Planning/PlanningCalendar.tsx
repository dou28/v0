import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Clock, MapPin, User, CheckCircle2, XCircle, Gauge, GripVertical, Folder } from "lucide-react";
import { cn } from "@/components/ui/utils";
import { toast } from "sonner";
import { supabase } from "@/utils/supabase/client";
import { formatDateFr, formatDateShortFr, formatTitleCase, formatKilometrage } from "@/utils/formatters";
import { PlanningCalendarProps, PlanningCourse, PlanningRecurrence, ContextMenuState, Driver, PlanningColumn, Vivier } from "./types";

export function PlanningCalendar({
  columns,
  drivers = [],
  recurrences,
  isDriver,
  currentDriverId,
  onDropRecurrence,
  onCourseClick,
  onCourseContextMenu,
  onKmButtonClick,
  onAddDriverClick,
  organizationId,
  loading,
  refreshTrigger,
  viewMode = "columns",
  dateView = "week",
  currentDate = new Date(),
  pendingEvents = [],
  displaySettings,
}: PlanningCalendarProps) {
  const [courses, setCourses] = useState<PlanningCourse[]>([]);
  const [selectedDate, setSelectedDate] = useState(currentDate);
  const [draggedRecurrence, setDraggedRecurrence] = useState<PlanningRecurrence | null>(null);
  const [hoveredDriver, setHoveredDriver] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [draggedDriverId, setDraggedDriverId] = useState<string | null>(null);
  const [draggedOverDriverId, setDraggedOverDriverId] = useState<string | null>(null);
  const [orderedDrivers, setOrderedDrivers] = useState<Driver[]>([]);
  const [deletedEvents, setDeletedEvents] = useState<PlanningCourse[]>([]);

  // Synchroniser selectedDate avec currentDate
  useEffect(() => {
    setSelectedDate(currentDate);
  }, [currentDate]);

  // Charger les courses
  const loadCourses = async () => {
    if (!organizationId) return;

    try {
      // Charger les courses sans la relation FK clients (qui peut ne pas exister)
      let query = supabase
        .from("planning_courses")
        .select(`
          *,
          recurrence:planning_recurrences(*)
        `);

      // Ajouter le filtre organization_id seulement si disponible
      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      // Si chauffeur, filtrer par son ID
      if (isDriver && currentDriverId) {
        query = query.eq("driver_id", currentDriverId);
      }

      const { data, error } = await query.order("scheduled_date", { ascending: true });

      if (error) {
        if (error.code === "42P01") {
          console.warn("Table planning_courses n'existe pas encore");
          setCourses([]);
          return;
        }
        // Si l'erreur est due à organization_id manquant, essayer sans filtre
        if (error.message?.includes("organization_id") || error.code === "42703") {
          console.warn("Colonne organization_id manquante, chargement sans filtre");
          let retryQuery = supabase
            .from("planning_courses")
            .select(`
              *,
              recurrence:planning_recurrences(*)
            `);
          
          if (isDriver && currentDriverId) {
            retryQuery = retryQuery.eq("driver_id", currentDriverId);
          }
          
          const { data: retryData, error: retryError } = await retryQuery.order("scheduled_date", { ascending: true });
          
          if (retryError) throw retryError;
          setCourses(retryData || []);
          return;
        }
        throw error;
      }

      setCourses(data || []);
    } catch (error: any) {
      console.error("Erreur chargement courses:", error);
      toast.error("Erreur lors du chargement des courses");
    }
  };

  useEffect(() => {
    loadCourses();
  }, [organizationId, isDriver, currentDriverId, refreshTrigger]);

  // Gérer le drag & drop
  const handleDragStart = (e: React.DragEvent, recurrence: PlanningRecurrence) => {
    setDraggedRecurrence(recurrence);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, driverId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setHoveredDriver(driverId);
  };

  const handleDrop = (e: React.DragEvent, driverId: string, date: Date) => {
    e.preventDefault();
    
    // Essayer de récupérer depuis dataTransfer (drag depuis RecurrencesList)
    try {
      const data = e.dataTransfer.getData("application/json");
      if (data) {
        const recurrence = JSON.parse(data);
        onDropRecurrence(recurrence.id, driverId, date);
        setDraggedRecurrence(null);
        setHoveredDriver(null);
        return;
      }
    } catch (err) {
      // Ignorer si ce n'est pas du JSON
    }
    
    // Fallback: utiliser draggedRecurrence si défini
    if (draggedRecurrence) {
      onDropRecurrence(draggedRecurrence.id, driverId, date);
      setDraggedRecurrence(null);
      setHoveredDriver(null);
    }
  };

  const handleDragEnd = () => {
    setDraggedRecurrence(null);
    setHoveredDriver(null);
  };

  // Initialiser l'ordre des chauffeurs depuis localStorage
  useEffect(() => {
    if (drivers.length === 0) return;

    try {
      const savedOrder = localStorage.getItem(`planning_drivers_order_${organizationId}`);
      if (savedOrder) {
        const orderArray = JSON.parse(savedOrder);
        const orderMap = new Map(orderArray.map((id: string, idx: number) => [id, idx]));
        const sorted = [...drivers].sort((a, b) => {
          const orderA = orderMap.get(a.id) ?? 999;
          const orderB = orderMap.get(b.id) ?? 999;
          return orderA - orderB;
        });
        setOrderedDrivers(sorted);
      } else {
        setOrderedDrivers(drivers);
      }
    } catch (error) {
      console.warn("Erreur chargement ordre chauffeurs:", error);
      setOrderedDrivers(drivers);
    }
  }, [drivers, organizationId]);

  // Gestion du drag-and-drop pour réorganiser les colonnes chauffeurs
  const handleDriverDragStart = (e: React.DragEvent, driverId: string) => {
    e.stopPropagation(); // Ne pas déclencher le drag des courses
    setDraggedDriverId(driverId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDriverDragOver = (e: React.DragEvent, driverId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedDriverId && draggedDriverId !== driverId) {
      setDraggedOverDriverId(driverId);
    }
  };

  const handleDriverDrop = (e: React.DragEvent, targetDriverId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedDriverId || draggedDriverId === targetDriverId) return;

    const newDrivers = [...orderedDrivers];
    const draggedIndex = newDrivers.findIndex(d => d.id === draggedDriverId);
    const targetIndex = newDrivers.findIndex(d => d.id === targetDriverId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      const [removed] = newDrivers.splice(draggedIndex, 1);
      newDrivers.splice(targetIndex, 0, removed);
      setOrderedDrivers(newDrivers);

      // Sauvegarder l'ordre dans localStorage
      const orderArray = newDrivers.map(d => d.id);
      try {
        localStorage.setItem(`planning_drivers_order_${organizationId}`, JSON.stringify(orderArray));
      } catch (error) {
        console.warn("Erreur sauvegarde ordre chauffeurs:", error);
      }
    }

    setDraggedDriverId(null);
    setDraggedOverDriverId(null);
  };

  const handleDriverDragEnd = () => {
    setDraggedDriverId(null);
    setDraggedOverDriverId(null);
  };

  // Utiliser orderedDrivers si disponible, sinon drivers
  const displayDrivers = orderedDrivers.length > 0 ? orderedDrivers : drivers;

  // Fonction pour déterminer le statut et la couleur du triangle
  const getCourseStatus = (course: PlanningCourse): { status: "validated" | "in_progress" | "urgent"; color: string } => {
    if (course.status === "completed") {
      return { status: "validated", color: "#10b981" }; // Vert
    }
    if (course.status === "no_show") {
      return { status: "urgent", color: "#ef4444" }; // Rouge
    }
    // Si la course est dans les 2 heures, considérer comme urgente
    const now = new Date();
    const courseTime = new Date(`${course.scheduled_date}T${course.scheduled_time || "00:00"}`);
    const diffHours = (courseTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours > 0 && diffHours <= 2) {
      return { status: "urgent", color: "#f97316" }; // Orange
    }
    return { status: "in_progress", color: "#3b82f6" }; // Bleu
  };

  // Combiner les courses sauvegardées avec les événements en attente
  const allCourses = useMemo(() => {
    const combined: (PlanningCourse & { isPending?: boolean })[] = [...courses];
    
    // Ajouter les événements en attente de type 'create'
    pendingEvents.forEach(event => {
      if (event.type === 'create' && event.courseData) {
        combined.push({
          ...event.courseData,
          id: event.eventId || event.courseData.id,
          isPending: true, // Marquer comme en attente
        } as PlanningCourse & { isPending?: boolean });
      }
    });
    
    return combined;
  }, [courses, pendingEvents]);

  // Vérifier si une course est en attente (non sauvegardée)
  const isCoursePending = (courseId: string): boolean => {
    return pendingEvents.some(event => 
      event.eventId === courseId || 
      (event.type === 'create' && event.courseData?.id === courseId)
    );
  };

  // Obtenir les courses pour un chauffeur et une date (inclut les événements en attente)
  const getCoursesForDriver = (driverId: string, date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    return allCourses.filter(
      (course) =>
        course.driver_id === driverId &&
        course.scheduled_date?.startsWith(dateStr)
    );
  };

  // Obtenir les récurrences pour un vivier (catégorie)
  const getRecurrencesForVivier = (category: string) => {
    return recurrences.filter(
      (recurrence) =>
        (recurrence.category || recurrence.type || "general").toLowerCase() === category.toLowerCase()
    );
  };

  // Utiliser columns si fourni, sinon créer depuis drivers (compatibilité)
  const displayColumns = useMemo<PlanningColumn[]>(() => {
    if (columns && columns.length > 0) {
      return columns;
    }
    // Fallback : créer des colonnes depuis drivers
    return drivers.map(driver => ({
      id: `driver-${driver.id}`,
      type: "driver" as const,
      name: driver.prenom && driver.nom ? `${driver.prenom} ${driver.nom}` : driver.email?.split("@")[0] || "Chauffeur",
      color: driver.color || "#e0e7ff",
      email: driver.email,
      nom: driver.nom,
      prenom: driver.prenom,
      vehicule: driver.vehicule,
    }));
  }, [columns, drivers]);

  // Obtenir l'ID du driver depuis une colonne (pour compatibilité)
  const getDriverIdFromColumn = (column: PlanningColumn): string | null => {
    if (column.type === "driver") {
      // Extraire l'ID depuis column.id qui est "driver-{id}"
      return column.id.replace("driver-", "");
    }
    return null;
  };

  // Obtenir la catégorie depuis une colonne vivier
  const getCategoryFromColumn = (column: PlanningColumn): string | null => {
    if (column.type === "vivier") {
      return column.category || column.id.replace("vivier-", "");
    }
    return null;
  };

  // Générer les dates selon la vue
  const getDates = () => {
    const dates: Date[] = [];
    const baseDate = new Date(selectedDate);

    if (dateView === "today") {
      dates.push(new Date(baseDate));
    } else if (dateView === "week") {
      const startOfWeek = new Date(baseDate);
      startOfWeek.setDate(baseDate.getDate() - baseDate.getDay() + 1); // Lundi
      for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        dates.push(date);
      }
    } else if (dateView === "month") {
      const startOfMonth = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
      const endOfMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
      const startOfWeek = new Date(startOfMonth);
      startOfWeek.setDate(startOfMonth.getDate() - startOfMonth.getDay() + 1);
      
      let currentDate = new Date(startOfWeek);
      while (currentDate <= endOfMonth || currentDate.getMonth() === baseDate.getMonth()) {
        dates.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
        if (dates.length >= 42) break; // 6 semaines max
      }
    }
    return dates;
  };

  const displayDates = getDates();

  // Extraire columnWidth depuis displaySettings
  const columnWidth = displaySettings?.columnWidth || 200;

  const handleCourseContextMenu = (e: React.MouseEvent, course: PlanningCourse) => {
    if (!isDriver) {
      // Seuls les régulateurs peuvent marquer venu/non-venu
      e.preventDefault();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        course,
      });
    }
  };

  const handleMarkStatus = async (status: "completed" | "no_show") => {
    if (!contextMenu?.course?.id) return;

    try {
      const { error } = await supabase
        .from("planning_courses")
        .update({ status })
        .eq("id", contextMenu.course.id);

      if (error) throw error;

      // Mettre à jour localement
      setCourses((prev) =>
        prev.map((c) =>
          c.id === contextMenu.course.id ? { ...c, status } : c
        )
      );

      toast.success(
        status === "completed"
          ? "Course marquée comme venue"
          : "Course marquée comme non-venue"
      );
      setContextMenu(null);
    } catch (error: any) {
      console.error("Erreur mise à jour statut:", error);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full" style={{ backgroundColor: '#FFFFFF' }}>
        <div style={{ color: '#000000', fontFamily: 'Arial, sans-serif', fontSize: '14px' }}>Chargement...</div>
      </div>
    );
  }

  // Vue Liste (si activée) - Style ClicRDV 2010
  if (viewMode === "list") {
    return (
      <div className="h-full flex flex-col overflow-y-auto" style={{ backgroundColor: '#FFFFFF' }}>
        <div className="p-4 space-y-2">
          {courses.map((course) => {
            const courseStatus = getCourseStatus(course);
            return (
              <div
                key={course.id}
                onClick={() => onCourseClick(course)}
                onContextMenu={(e) => onCourseContextMenu(e, course)}
                className="cursor-pointer"
                style={{
                  padding: '8px',
                  border: '1px solid #e0e0e0',
                  borderLeft: `4px solid ${courseStatus.color}`,
                  backgroundColor: '#FFFFFF',
                  fontFamily: 'Arial, sans-serif',
                  fontSize: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#000000' }}>
                      {course.scheduled_time || "00:00"} | {course.recurrence?.title ? formatTitleCase(course.recurrence.title) : "Course"}
                    </div>
                    {course.pickup_address && (
                      <div style={{ fontSize: '10px', color: '#666666', marginTop: '2px' }}>
                        {formatTitleCase(course.pickup_address)}
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '10px', color: '#666666' }}>
                    {formatDateFr(course.scheduled_date)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Générer les heures de 07:00 à 20:00 (comme ClicRDV)
  const hours = Array.from({ length: 14 }, (_, i) => 7 + i); // 7 à 20
  
  // Générer les créneaux de 15min (4 créneaux par heure = 40px chacun)
  const timeSlots: Array<{ hour: number; minutes: number; display: string }> = [];
  hours.forEach(hour => {
    [0, 15, 30, 45].forEach(minutes => {
      timeSlots.push({
        hour,
        minutes,
        display: `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
      });
    });
  });

  // Vue Colonnes (par défaut) - Design ClicRDV 2010 FLAT (Tableau HTML rigide)
  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: '#FFFFFF', fontFamily: 'Arial, sans-serif' }}>
      <div className="flex-1 overflow-auto" style={{ backgroundColor: '#FFFFFF' }}>
        <table 
          style={{ 
            width: '100%', 
            borderCollapse: 'collapse',
            backgroundColor: '#FFFFFF',
          }}
          cellSpacing="0"
          cellPadding="0"
        >
          <thead style={{ position: 'sticky', top: 0, zIndex: 20, backgroundColor: '#FFFFFF' }}>
            {/* Première ligne : Noms des chauffeurs avec colspan pour chaque date */}
            <tr>
              <th 
                rowSpan={2}
                style={{ 
                  width: '80px',
                  minWidth: '80px',
                  backgroundColor: '#f5f5f5',
                  border: '1px solid #e0e0e0',
                  padding: '4px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  color: '#000000',
                  position: 'sticky',
                  left: 0,
                  zIndex: 21,
                }}
              >
                Heure
              </th>
              {/* Colonnes Chauffeurs/Viviers avec colspan pour chaque date */}
              {displayColumns.map((column) => {
                const driverId = getDriverIdFromColumn(column);
                const isVivier = column.type === "vivier";
                return (
                  <th
                    key={column.id}
                    colSpan={displayDates.length}
                    style={{
                      backgroundColor: column.color || "#EBF5FF",
                      border: '1px solid #e0e0e0',
                      padding: '4px',
                      textAlign: 'center',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      color: '#000000',
                      verticalAlign: 'top',
                    }}
                    draggable
                    onDragStart={(e) => {
                      if (driverId) {
                        handleDriverDragStart(e, driverId);
                      } else {
                        setDraggedDriverId(column.id);
                        e.dataTransfer.effectAllowed = "move";
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (driverId) {
                        handleDriverDragOver(e, driverId);
                      } else {
                        if (draggedDriverId && draggedDriverId !== column.id) {
                          setDraggedOverDriverId(column.id);
                        }
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (driverId) {
                        handleDriverDrop(e, driverId);
                      }
                    }}
                    onDragEnd={() => {
                      handleDriverDragEnd();
                      setDraggedDriverId(null);
                      setDraggedOverDriverId(null);
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      {isVivier ? (
                        <>
                          <Folder className="h-4 w-4" style={{ color: '#000000' }} />
                          <div style={{ fontSize: '11px', fontWeight: 'bold' }}>{column.name}</div>
                          <div style={{ fontSize: '10px', color: '#666666' }}>
                            ({getRecurrencesForVivier(column.category || "").length})
                          </div>
                        </>
                      ) : (
                        <>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              backgroundColor: column.color || "#EBF5FF",
                              border: '1px solid #e0e0e0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: 'bold',
                              color: '#000000',
                              marginBottom: '2px',
                            }}
                          >
                            {(column.prenom?.[0] || column.nom?.[0] || column.email?.[0] || "?").toUpperCase()}
                          </div>
                          <div style={{ fontSize: '11px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                            {column.name}
                          </div>
                          {onKmButtonClick && driverId && (
                            <button
                              onClick={() => onKmButtonClick(driverId)}
                              style={{
                                width: '100%',
                                height: '20px',
                                fontSize: '9px',
                                border: '1px solid #e0e0e0',
                                color: '#000000',
                                backgroundColor: '#FFFFFF',
                                cursor: 'pointer',
                                padding: '2px',
                              }}
                            >
                              <Gauge className="h-2 w-2 inline mr-0.5" />
                              KM
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
            {/* Deuxième ligne : Dates pour chaque colonne chauffeur */}
            <tr>
              {displayColumns.map((column) => 
                displayDates.map((date, idx) => (
                  <th
                    key={`${column.id}-${idx}`}
                    style={{
                      minWidth: '150px',
                      backgroundColor: column.color || "#EBF5FF",
                      border: '1px solid #e0e0e0',
                      padding: '4px',
                      textAlign: 'center',
                      fontSize: '11px',
                      color: '#666666',
                    }}
                  >
                    <div>{date.toLocaleDateString("fr-FR", { weekday: "short" })}</div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: date.toDateString() === new Date().toDateString() ? '#0066CC' : '#000000' }}>
                      {date.getDate()}
                    </div>
                    <div>{date.toLocaleDateString("fr-FR", { month: "short" })}</div>
                  </th>
                ))
              )}
            </tr>
          </thead>

          <tbody>
            {timeSlots.map((slot, slotIdx) => {
              // Afficher l'heure uniquement pour le premier créneau de chaque heure (00)
              const showHour = slot.minutes === 0;
              
              return (
                <tr key={`${slot.hour}-${slot.minutes}`} style={{ height: '40px' }}>
                  {/* Cellule Heure (sticky) */}
                  <td
                    style={{
                      backgroundColor: '#f5f5f5',
                      border: '1px solid #e0e0e0',
                      padding: '2px 4px',
                      fontSize: '11px',
                      color: '#000000',
                      fontFamily: 'Arial, monospace',
                      textAlign: 'right',
                      position: 'sticky',
                      left: 0,
                      zIndex: 10,
                      verticalAlign: 'top',
                    }}
                  >
                    {showHour && (
                      <div style={{ lineHeight: '40px' }}>
                        {String(slot.hour).padStart(2, '0')}:00
                      </div>
                    )}
                  </td>
                  
                  {/* Cellules Chauffeurs/Viviers × Dates */}
                  {displayColumns.map((column) => {
                    const driverId = getDriverIdFromColumn(column);
                    const category = getCategoryFromColumn(column);
                    const isVivier = column.type === "vivier";
                    
                    // Trouver les courses/récurrences pour ce créneau
                    const slotTime = `${String(slot.hour).padStart(2, '0')}:${String(slot.minutes).padStart(2, '0')}`;
                    
                    return displayDates.map((date, dateIdx) => {
                      const dateStr = date.toISOString().split("T")[0];
                      
                      // Pour les chauffeurs: courses
                      let coursesForSlot: PlanningCourse[] = [];
                      if (!isVivier && driverId) {
                        const dayCourses = getCoursesForDriver(driverId, date);
                        coursesForSlot = dayCourses.filter(course => {
                          const courseTime = course.scheduled_time || "12:00";
                          return courseTime === slotTime;
                        });
                      }
                      
                      // Pour les viviers: récurrences
                      let recurrencesForSlot: PlanningRecurrence[] = [];
                      if (isVivier) {
                        const dayRecurrences = getRecurrencesForVivier(category || "");
                        recurrencesForSlot = dayRecurrences.filter(recurrence => {
                          const recurrenceTime = recurrence.scheduled_time || "12:00";
                          return recurrenceTime === slotTime;
                        });
                      }
                      
                      return (
                        <td
                          key={`${column.id}-${dateIdx}`}
                          style={{
                            backgroundColor: column.color || "#EBF5FF",
                            border: '1px solid #e0e0e0',
                            padding: '0',
                            position: 'relative',
                            verticalAlign: 'top',
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (driverId) {
                              handleDragOver(e, driverId);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (!driverId) return;
                            
                            const targetDateTime = new Date(date);
                            targetDateTime.setHours(slot.hour, slot.minutes, 0, 0);
                            handleDrop(e, driverId, targetDateTime);
                          }}
                        >
                          {/* Afficher les courses pour les chauffeurs */}
                          {!isVivier && coursesForSlot.map((course) => {
                            const courseStatus = getCourseStatus(course);
                            const duration = course.duration_minutes || 30;
                            const rowSpan = Math.max(1, Math.ceil(duration / 15));
                            
                            return (
                              <div
                                key={course.id}
                                onClick={() => onCourseClick(course)}
                                onContextMenu={(e) => handleCourseContextMenu(e, course)}
                                style={{
                                  position: 'absolute',
                                  top: '0',
                                  left: '2px',
                                  right: '2px',
                                  height: `${rowSpan * 40 - 4}px`,
                                  border: isCoursePending(course.id) ? '1px dashed #999999' : '1px solid #999999',
                                  borderLeft: `4px solid ${courseStatus.color}`,
                                  backgroundColor: '#FFFFFF',
                                  padding: '2px 4px',
                                  fontSize: '10px',
                                  fontFamily: 'Arial, sans-serif',
                                  cursor: 'pointer',
                                  overflow: 'hidden',
                                  zIndex: 5,
                                }}
                              >
                                <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#000000', lineHeight: '1.2' }}>
                                  {course.scheduled_time || "00:00"} | {course.recurrence?.title ? formatTitleCase(course.recurrence.title) : "Course"}
                                </div>
                                {course.pickup_address && (
                                  <div style={{ fontSize: '9px', color: '#666666', lineHeight: '1.2', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {formatTitleCase(course.pickup_address)}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          
                          {/* Afficher les récurrences pour les viviers */}
                          {isVivier && recurrencesForSlot.map((recurrence) => {
                            const duration = recurrence.duration_minutes || 30;
                            const rowSpan = Math.max(1, Math.ceil(duration / 15));
                            
                            return (
                              <div
                                key={recurrence.id}
                                draggable
                                onDragStart={(e) => {
                                  setDraggedRecurrence(recurrence);
                                  e.dataTransfer.effectAllowed = "copy";
                                }}
                                style={{
                                  position: 'absolute',
                                  top: '0',
                                  left: '2px',
                                  right: '2px',
                                  height: `${rowSpan * 40 - 4}px`,
                                  border: '1px solid #999999',
                                  backgroundColor: '#FFFFFF',
                                  padding: '2px 4px',
                                  fontSize: '10px',
                                  fontFamily: 'Arial, sans-serif',
                                  cursor: 'move',
                                  overflow: 'hidden',
                                  zIndex: 5,
                                }}
                              >
                                <div style={{ fontSize: '10px', fontWeight: 'bold', color: '#000000', lineHeight: '1.2' }}>
                                  {recurrence.scheduled_time || "00:00"} | {recurrence.title ? formatTitleCase(recurrence.title) : "Récurrence"}
                                </div>
                                {recurrence.pickup_address && (
                                  <div style={{ fontSize: '9px', color: '#666666', lineHeight: '1.2', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {formatTitleCase(recurrence.pickup_address)}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </td>
                      );
                    });
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {displayColumns.length === 0 && (
          <div style={{ 
            position: 'absolute', 
            top: '50%', 
            left: '50%', 
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            padding: '32px',
            border: '1px solid #e0e0e0',
            backgroundColor: '#FFFFFF',
          }}>
            <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#000000', marginBottom: '8px' }}>Aucun chauffeur trouvé</p>
            <p style={{ fontSize: '11px', color: '#666666', marginBottom: '16px' }}>
              Les chauffeurs doivent être configurés dans <code style={{ backgroundColor: '#F0F0F0', padding: '2px 4px', fontSize: '10px' }}>organization_members</code> avec le rôle 'chauffeur' ou 'driver'
            </p>
            <Button
              onClick={() => {
                if (onAddDriverClick) {
                  onAddDriverClick();
                }
              }}
              style={{ 
                backgroundColor: '#0066CC', 
                color: '#FFFFFF', 
                border: '1px solid #0066CC', 
                padding: '6px 12px', 
                fontSize: '11px', 
                fontFamily: 'Arial, sans-serif',
                cursor: 'pointer',
              }}
            >
              Ajouter un chauffeur
            </Button>
          </div>
        )}
      </div>

      {/* Menu contextuel - Style ClicRDV 2010 */}
      <AnimatePresence>
        {contextMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setContextMenu(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed z-50 p-2 min-w-[200px]"
              style={{
                left: contextMenu.x,
                top: contextMenu.y,
                backgroundColor: '#FFFFFF',
                border: '1px solid #e0e0e0',
                fontFamily: 'Arial, sans-serif',
              }}
            >
              <div className="space-y-1">
                <button
                  onClick={() => handleMarkStatus("completed")}
                  style={{
                    width: '100%',
                    padding: '6px 12px',
                    fontSize: '11px',
                    textAlign: 'left',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #e0e0e0',
                    color: '#10b981',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#FFFFFF'}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Marquer venue
                </button>
                <button
                  onClick={() => handleMarkStatus("no_show")}
                  style={{
                    width: '100%',
                    padding: '6px 12px',
                    fontSize: '11px',
                    textAlign: 'left',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #e0e0e0',
                    color: '#ef4444',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#FFFFFF'}
                >
                  <XCircle className="h-4 w-4" />
                  Marquer non-venue
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
