import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { MapPin, Clock, User, CheckCircle2, XCircle, Plus, GripVertical } from "lucide-react";
import { cn } from "../../ui/utils";
import { PlanningRecurrence, RecurrencesListProps } from "./types";
import { toast } from "sonner";
import { supabase } from "../../../lib/supabase";
import { formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface Vivier {
  id: string;
  name: string;
  color: string;
  icon?: string;
  order?: number;
}

interface ViviersListProps extends RecurrencesListProps {
  onAddVivier?: () => void;
  onAddRecurrenceToVivier?: (vivierId: string) => void;
  organizationId: string | null;
}

const DEFAULT_VIVIERS: Vivier[] = [
  { id: "general", name: "Général", color: "#10b981", icon: "📋", order: 0 },
  { id: "taxi", name: "Taxi", color: "#3b82f6", icon: "🚕", order: 1 },
  { id: "dame", name: "DAME", color: "#8b5cf6", icon: "👵", order: 2 },
];

const STORAGE_KEY_VIVIERS_ORDER = "planning_viviers_order";
const STORAGE_KEY_DRIVERS_ORDER = "planning_drivers_order";

export function ViviersList({ 
  recurrences, 
  onSelect, 
  selectedId, 
  onMarkStatus,
  onAddVivier,
  onAddRecurrenceToVivier,
  organizationId 
}: ViviersListProps) {
  const [viviers, setViviers] = useState<Vivier[]>(DEFAULT_VIVIERS);
  const [categories, setCategories] = useState<any[]>([]);
  const [draggedVivierId, setDraggedVivierId] = useState<string | null>(null);
  const [draggedOverVivierId, setDraggedOverVivierId] = useState<string | null>(null);

  // Charger les catégories depuis planning_categories
  useEffect(() => {
    if (!organizationId) return;

    const loadCategories = async () => {
      try {
        // Essayer de charger depuis planning_categories
        const { data: categoriesData, error: categoriesError } = await supabase
          .from("planning_categories")
          .select("*")
          .eq("organization_id", organizationId)
          .order("order_index", { ascending: true });

        if (!categoriesError && categoriesData && categoriesData.length > 0) {
          const formattedCategories = categoriesData.map((cat) => ({
            id: cat.id || cat.name?.toLowerCase() || cat.slug,
            name: cat.name || cat.title || "Catégorie",
            color: cat.color || "#a855f7",
            icon: cat.icon || "",
            order: cat.order_index || 0,
          }));
          setCategories(formattedCategories);
        }
      } catch (error: any) {
        console.warn("Erreur chargement planning_categories:", error);
      }
    };

    loadCategories();
  }, [organizationId]);

  // Charger l'ordre depuis localStorage
  useEffect(() => {
    try {
      const savedOrder = localStorage.getItem(`${STORAGE_KEY_VIVIERS_ORDER}_${organizationId}`);
      if (savedOrder) {
        const orderArray = JSON.parse(savedOrder);
        // Réorganiser les viviers selon l'ordre sauvegardé
        setViviers(prev => {
          const orderMap = new Map(orderArray.map((id: string, idx: number) => [id, idx]));
          return [...prev].sort((a, b) => {
            const orderA = orderMap.get(a.id) ?? a.order ?? 999;
            const orderB = orderMap.get(b.id) ?? b.order ?? 999;
            return orderA - orderB;
          });
        });
      }
    } catch (error) {
      console.warn("Erreur chargement ordre viviers:", error);
    }
  }, [organizationId]);

  // Utiliser les catégories chargées ou les viviers par défaut
  const allViviers = useMemo(() => {
    if (categories.length > 0) {
      return categories;
    }

    const vivierMap = new Map<string, Vivier>();
    
    // Ajouter les viviers par défaut
    DEFAULT_VIVIERS.forEach(v => vivierMap.set(v.id, v));
    
    // Extraire les viviers depuis les récurrences
    recurrences.forEach(recurrence => {
      const category = (recurrence.category || recurrence.type || "general").toLowerCase();
      if (!vivierMap.has(category)) {
        vivierMap.set(category, {
          id: category,
          name: category.charAt(0).toUpperCase() + category.slice(1),
          color: recurrence.color || `hsl(${category.length * 50 % 360}, 70%, 60%)`,
          order: 999,
        });
      }
    });
    
    return Array.from(vivierMap.values());
  }, [categories, recurrences]);

  // Grouper les récurrences par vivier
  const recurrencesByVivier = useMemo(() => {
    const grouped = new Map<string, PlanningRecurrence[]>();
    
    allViviers.forEach(vivier => {
      grouped.set(vivier.id, []);
    });
    
    recurrences.forEach(recurrence => {
      const category = (recurrence.category || recurrence.type || "general").toLowerCase();
      const vivierId = allViviers.find(v => v.id === category)?.id || "general";
      const group = grouped.get(vivierId) || [];
      group.push(recurrence);
      grouped.set(vivierId, group);
    });
    
    return grouped;
  }, [recurrences, allViviers]);

  // Gestion du drag-and-drop pour réorganiser les colonnes
  const handleVivierDragStart = (e: React.DragEvent, vivierId: string) => {
    setDraggedVivierId(vivierId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleVivierDragOver = (e: React.DragEvent, vivierId: string) => {
    e.preventDefault();
    if (draggedVivierId && draggedVivierId !== vivierId) {
      setDraggedOverVivierId(vivierId);
    }
  };

  const handleVivierDrop = (e: React.DragEvent, targetVivierId: string) => {
    e.preventDefault();
    if (!draggedVivierId || draggedVivierId === targetVivierId) return;

    const newViviers = [...allViviers];
    const draggedIndex = newViviers.findIndex(v => v.id === draggedVivierId);
    const targetIndex = newViviers.findIndex(v => v.id === targetVivierId);

    if (draggedIndex !== -1 && targetIndex !== -1) {
      // Réorganiser les viviers
      const [removed] = newViviers.splice(draggedIndex, 1);
      newViviers.splice(targetIndex, 0, removed);

      setViviers(newViviers);

      // Sauvegarder l'ordre dans localStorage
      const orderArray = newViviers.map(v => v.id);
      try {
        localStorage.setItem(`${STORAGE_KEY_VIVIERS_ORDER}_${organizationId}`, JSON.stringify(orderArray));
      } catch (error) {
        console.warn("Erreur sauvegarde ordre viviers:", error);
      }
    }

    setDraggedVivierId(null);
    setDraggedOverVivierId(null);
  };

  const handleVivierDragEnd = () => {
    setDraggedVivierId(null);
    setDraggedOverVivierId(null);
  };

  const handleDragStart = (e: React.DragEvent, recurrence: PlanningRecurrence) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/json", JSON.stringify(recurrence));
  };

  const handleMarkStatus = async (e: React.MouseEvent, recurrenceId: string, status: "completed" | "no_show") => {
    e.stopPropagation();
    
    try {
      const { error } = await supabase
        .from("planning_courses")
        .update({ status })
        .eq("recurrence_id", recurrenceId);

      if (error) throw error;

      toast.success(status === "completed" ? "Récurrence marquée comme venue" : "Récurrence marquée comme non-venue");
      
      if (onMarkStatus) {
        onMarkStatus(recurrenceId, status);
      }
    } catch (error: any) {
      console.error("Erreur mise à jour statut:", error);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  if (allViviers.length === 0 && recurrences.length === 0) {
    return (
      <div className="text-center py-8 text-purple-300">
        <p className="text-sm mb-4">Aucune récurrence disponible</p>
        {onAddVivier && (
          <Button
            onClick={onAddVivier}
            size="sm"
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-3d-strong"
          >
            <Plus className="h-4 w-4 mr-2" />
            Créer un vivier
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* En-tête */}
      <div className="flex-shrink-0 p-3 border-b border-purple-500/20">
        <h3 className="text-sm font-semibold text-purple-200">Centre de Dispatch</h3>
      </div>

      {/* Colonnes horizontales de viviers avec scroll horizontal */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex h-full gap-3 p-3" style={{ minWidth: "max-content" }}>
          {allViviers.map((vivier) => {
            const vivierRecurrences = recurrencesByVivier.get(vivier.id) || [];
            const isDragging = draggedVivierId === vivier.id;
            const isDraggedOver = draggedOverVivierId === vivier.id;

            return (
              <motion.div
                key={vivier.id}
                draggable
                onDragStart={(e) => handleVivierDragStart(e, vivier.id)}
                onDragOver={(e) => handleVivierDragOver(e, vivier.id)}
                onDrop={(e) => handleVivierDrop(e, vivier.id)}
                onDragEnd={handleVivierDragEnd}
                className={cn(
                  "w-[280px] flex-shrink-0 flex flex-col border-2 rounded-lg overflow-hidden shadow-3d-soft transition-all",
                  isDragging && "opacity-50",
                  isDraggedOver && "border-purple-400 ring-2 ring-purple-400/50",
                  !isDragging && !isDraggedOver && "border-purple-500/30"
                )}
                style={{
                  borderLeftColor: vivier.color,
                  borderLeftWidth: "4px",
                  backgroundColor: "rgba(15, 23, 42, 0.3)",
                }}
              >
                {/* En-tête du vivier avec bouton + et drag handle */}
                <div className="flex-shrink-0 flex items-center justify-between p-2 bg-gradient-to-r from-purple-900/30 to-indigo-900/20 border-b border-purple-500/20">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <GripVertical className="h-4 w-4 text-purple-400 cursor-move flex-shrink-0" />
                    {vivier.icon && <span className="text-base flex-shrink-0">{vivier.icon}</span>}
                    <h4 className="font-semibold text-white text-sm truncate">{vivier.name}</h4>
                    <Badge
                      variant="outline"
                      className="text-xs border-purple-500/30 text-purple-300 bg-purple-900/20 flex-shrink-0"
                    >
                      {vivierRecurrences.length}
                    </Badge>
                  </div>
                  {onAddRecurrenceToVivier && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onAddRecurrenceToVivier(vivier.id)}
                      className="h-6 w-6 p-0 text-purple-300 hover:text-white hover:bg-purple-900/40 flex-shrink-0"
                      title={`Créer une récurrence dans ${vivier.name}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  )}
                </div>

                {/* Liste des récurrences (compactes) */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                  {vivierRecurrences.length === 0 ? (
                    <div className="text-center py-8 text-purple-400 text-xs">
                      Aucune récurrence
                    </div>
                  ) : (
                    vivierRecurrences.map((recurrence) => (
                      <motion.div
                        key={recurrence.id}
                        whileHover={{ scale: 1.02, y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onSelect(recurrence)}
                        draggable
                        onDragStart={(e) => handleDragStart(e, recurrence)}
                        className="cursor-move"
                      >
                        <Card
                          className={cn(
                            "p-2 shadow-3d-strong border-2 transition-all bg-gradient-to-br from-purple-900/20 to-indigo-900/20",
                            selectedId === recurrence.id
                              ? "border-purple-500 bg-purple-500/20 ring-2 ring-purple-400/50"
                              : "border-purple-500/30 hover:bg-purple-900/30 hover:border-purple-400/50"
                          )}
                          style={{
                            borderLeftColor: vivier.color,
                            borderLeftWidth: "3px",
                          }}
                        >
                          <div className="space-y-1">
                            {/* Nom du client en gras (compact) */}
                            <div className="font-bold text-white text-xs line-clamp-1">
                              {recurrence.client_name ? formatTitleCase(recurrence.client_name) : formatTitleCase(recurrence.title)}
                            </div>
                            
                            {/* Adresse de destination en petit (compact) */}
                            {recurrence.pickup_address && (
                              <div className="flex items-start gap-1 text-[10px] text-purple-300">
                                <MapPin className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                                <span className="line-clamp-1">{formatTitleCase(recurrence.pickup_address)}</span>
                              </div>
                            )}

                            {/* Heure (compact) */}
                            {recurrence.scheduled_time && (
                              <div className="flex items-center gap-1 text-[10px] text-purple-400">
                                <Clock className="h-2.5 w-2.5 flex-shrink-0" />
                                <span>{recurrence.scheduled_time}</span>
                              </div>
                            )}

                            {/* Boutons Venu/Non-venu très compacts */}
                            <div className="flex gap-1 mt-1.5 pt-1.5 border-t border-purple-500/20">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => handleMarkStatus(e, recurrence.id, "completed")}
                                className="flex-1 text-[10px] h-5 bg-green-600/20 hover:bg-green-600/30 text-green-300 border border-green-500/30 shadow-3d-soft px-1"
                              >
                                <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
                                Venu
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => handleMarkStatus(e, recurrence.id, "no_show")}
                                className="flex-1 text-[10px] h-5 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 shadow-3d-soft px-1"
                              >
                                <XCircle className="h-2.5 w-2.5 mr-0.5" />
                                Non-venu
                              </Button>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    ))
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
