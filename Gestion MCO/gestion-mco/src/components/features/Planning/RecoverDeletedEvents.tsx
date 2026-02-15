import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Clock, MapPin, User, RotateCcw, Trash2, X } from "lucide-react";
import { cn } from "../../ui/utils";
import { PlanningCourse } from "./types";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { formatDateTimeFr, formatTitleCase } from "@/utils/formatters";

interface RecoverDeletedEventsProps {
  open: boolean;
  onClose: () => void;
  deletedEvents: PlanningCourse[];
  onRecover: (eventId: string) => void;
  onDeletePermanently?: (eventId: string) => void;
  organizationId?: string | null;
}

export function RecoverDeletedEvents({
  open,
  onClose,
  deletedEvents,
  onRecover,
  onDeletePermanently,
  organizationId,
}: RecoverDeletedEventsProps) {
  const [selectedEvent, setSelectedEvent] = useState<PlanningCourse | null>(null);

  // Trier par date de suppression (plus récent en premier)
  const sortedEvents = [...deletedEvents].sort((a, b) => {
    const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
    const dateB = new Date(b.updated_at || b.created_at || 0).getTime();
    return dateB - dateA;
  });

  const handleRecover = (eventId: string) => {
    onRecover(eventId);
    toast.success("Événement récupéré avec succès");
    setSelectedEvent(null);
  };

  const handleDeletePermanently = (eventId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer définitivement cet événement ? Cette action est irréversible.")) {
      return;
    }
    if (onDeletePermanently) {
      onDeletePermanently(eventId);
      toast.success("Événement supprimé définitivement");
    }
    setSelectedEvent(null);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "Date inconnue";
    return formatDateTimeFr(dateStr);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl bg-gradient-to-br from-purple-950 to-indigo-950 border-purple-500/30 text-white shadow-3d-strong max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-purple-400" />
              <span>Événements supprimés</span>
              {deletedEvents.length > 0 && (
                <Badge variant="secondary" className="bg-purple-700/50 text-purple-200">
                  {deletedEvents.length}
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-purple-200 hover:text-white hover:bg-purple-900/30"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
          <DialogDescription className="text-purple-300">
            Récupérez ou supprimez définitivement les événements supprimés récemment
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-3">
          {sortedEvents.length === 0 ? (
            <div className="text-center py-12 text-purple-300">
              <Trash2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Aucun événement supprimé</p>
            </div>
          ) : (
            <AnimatePresence>
              {sortedEvents.map((event) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className={cn(
                      "p-4 shadow-3d-soft border-2 transition-all bg-gradient-to-br from-purple-900/20 to-indigo-900/20",
                      selectedEvent?.id === event.id
                        ? "border-purple-400 bg-purple-500/20 ring-2 ring-purple-400/50"
                        : "border-purple-500/30 hover:bg-purple-900/30 hover:border-purple-400/50 cursor-pointer"
                    )}
                    onClick={() => setSelectedEvent(event)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        {/* En-tête avec heure et date */}
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-purple-200">
                            <Clock className="h-4 w-4" />
                            <span className="font-semibold">
                              {event.scheduled_time || "00:00"}
                            </span>
                          </div>
                          <div className="text-xs text-purple-400">
                            {event.scheduled_date
                              ? formatDateTimeFr(event.scheduled_date)
                              : "Date inconnue"}
                          </div>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs border-red-500/30 text-red-300 bg-red-500/10",
                              event.status === "completed" && "border-green-500/30 text-green-300 bg-green-500/10",
                              event.status === "cancelled" && "border-orange-500/30 text-orange-300 bg-orange-500/10"
                            )}
                          >
                            {event.status === "completed"
                              ? "Venue"
                              : event.status === "cancelled"
                              ? "Annulée"
                              : "Planifiée"}
                          </Badge>
                        </div>

                        {/* Titre de la récurrence */}
                        {event.recurrence?.title && (
                          <div className="font-semibold text-white text-sm">
                            {formatTitleCase(event.recurrence.title)}
                          </div>
                        )}

                        {/* Client */}
                        {event.recurrence?.client_name && (
                          <div className="flex items-center gap-1.5 text-xs text-purple-200">
                            <User className="h-3.5 w-3.5 flex-shrink-0" />
                            <span>{formatTitleCase(event.recurrence.client_name)}</span>
                          </div>
                        )}

                        {/* Adresse */}
                        {event.pickup_address && (
                          <div className="flex items-start gap-1.5 text-xs text-purple-300">
                            <MapPin className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                            <span className="line-clamp-2">{formatTitleCase(event.pickup_address)}</span>
                          </div>
                        )}

                        {/* Date de suppression */}
                        <div className="text-xs text-purple-500 pt-1 border-t border-purple-500/20">
                          Supprimé le {formatDate(event.updated_at || event.created_at)}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRecover(event.id);
                          }}
                          className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-3d-strong text-white"
                        >
                          <RotateCcw className="h-3 w-3 mr-1.5" />
                          Récupérer
                        </Button>
                        {onDeletePermanently && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePermanently(event.id);
                            }}
                            className="border-red-500/50 text-red-400 hover:bg-red-500/10 shadow-3d-soft"
                          >
                            <Trash2 className="h-3 w-3 mr-1.5" />
                            Supprimer
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        <div className="flex-shrink-0 pt-4 border-t border-purple-500/20 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-purple-500/30 text-purple-200 hover:bg-purple-900/30"
          >
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
