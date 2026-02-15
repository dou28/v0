import { motion } from "motion/react";
import { Card } from "../../ui/card";
import { Button } from "../../ui/button";
import { MapPin, Clock, User, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "../../ui/utils";
import { PlanningRecurrence, RecurrencesListProps } from "./types";
import { toast } from "sonner";
import { supabase } from "../../../lib/supabase";
import { formatTitleCase } from "@/utils/formatters";

export function RecurrencesList({ recurrences, onSelect, selectedId, onMarkStatus }: RecurrencesListProps) {
  if (recurrences.length === 0) {
    return (
      <div className="text-center py-8 text-purple-300">
        <p className="text-sm">Aucune récurrence disponible</p>
      </div>
    );
  }

  const handleDragStart = (e: React.DragEvent, recurrence: PlanningRecurrence) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/json", JSON.stringify(recurrence));
  };

  const handleMarkStatus = async (e: React.MouseEvent, recurrenceId: string, status: "completed" | "no_show") => {
    e.stopPropagation();
    
    try {
      // Mettre à jour toutes les courses liées à cette récurrence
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

  return (
    <div className="space-y-3">
      {recurrences.map((recurrence) => (
        <motion.div
          key={recurrence.id}
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelect(recurrence)}
          draggable
          onDragStart={(e) => handleDragStart(e, recurrence)}
          className="cursor-move"
        >
          <Card
            className={cn(
              "p-4 shadow-3d-strong border-2 transition-all bg-gradient-to-br from-purple-900/20 to-indigo-900/20",
              selectedId === recurrence.id
                ? "border-purple-500 bg-purple-500/20 ring-2 ring-purple-400/50"
                : "border-purple-500/30 hover:bg-purple-900/30 hover:border-purple-400/50"
            )}
            style={{
              borderLeftColor: recurrence.color || "#a855f7",
              borderLeftWidth: "4px",
            }}
          >
            <div className="space-y-2">
              <h3 className="font-semibold text-white text-sm">{formatTitleCase(recurrence.title)}</h3>
              
              {recurrence.client_name && (
                <div className="flex items-center gap-2 text-xs text-purple-200">
                  <User className="h-3 w-3" />
                  <span>{formatTitleCase(recurrence.client_name)}</span>
                </div>
              )}

              {recurrence.scheduled_time && (
                <div className="flex items-center gap-2 text-xs text-purple-200">
                  <Clock className="h-3 w-3" />
                  <span>{recurrence.scheduled_time}</span>
                </div>
              )}

              {recurrence.pickup_address && (
                <div className="flex items-start gap-2 text-xs text-purple-300">
                  <MapPin className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span className="line-clamp-2">{formatTitleCase(recurrence.pickup_address)}</span>
                </div>
              )}

              {recurrence.recurrence_pattern && (
                <div className="text-xs text-purple-400 mt-2">
                  {recurrence.recurrence_pattern}
                </div>
              )}

              {/* Boutons Venu/Non-venu */}
              <div className="flex gap-2 mt-3 pt-3 border-t border-purple-500/20">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => handleMarkStatus(e, recurrence.id, "completed")}
                  className="flex-1 text-xs h-7 bg-green-600/20 hover:bg-green-600/30 text-green-300 border border-green-500/30 shadow-3d-soft"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Venu
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => handleMarkStatus(e, recurrence.id, "no_show")}
                  className="flex-1 text-xs h-7 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 shadow-3d-soft"
                >
                  <XCircle className="h-3 w-3 mr-1" />
                  Non-venu
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
