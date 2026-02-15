import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../../ui/sheet";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { X, User, MapPin, Phone, Mail, StickyNote, CheckCircle2, XCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";
import { ClientDetailsDrawerProps, Client, Note } from "./types";
import { formatDateFr, formatTitleCase, formatNomFamille } from "@/utils/formatters";

export function ClientDetailsDrawer({
  open,
  onClose,
  course,
  organizationId,
}: ClientDetailsDrawerProps) {
  const [client, setClient] = useState<Client | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);

  // Charger les détails du client
  useEffect(() => {
    if (!course?.client_id || !organizationId || !open) {
      setClient(null);
      setNotes([]);
      return;
    }

    const loadClientDetails = async () => {
      setLoading(true);
      try {
        // Charger le client
        const { data: clientData, error: clientError } = await supabase
          .from("clients")
          .select("*")
          .eq("id", course.client_id)
          .eq("organization_id", organizationId)
          .single();

        if (clientError) throw clientError;
        setClient(clientData);

        // Charger les notes du client
        const { data: notesData, error: notesError } = await supabase
          .from("notes")
          .select("*")
          .eq("organization_id", organizationId)
          .or(`vehicleId.is.null,vehicleId.eq.${course.vehicle_id || "null"}`)
          .order("created_at", { ascending: false })
          .limit(10);

        if (notesError && notesError.code !== "42P01") {
          throw notesError;
        }
        setNotes(notesData || []);
      } catch (error: any) {
        console.error("Erreur chargement client:", error);
        toast.error("Erreur lors du chargement des détails");
      } finally {
        setLoading(false);
      }
    };

    loadClientDetails();
  }, [course, organizationId, open]);

  const handleMarkStatus = async (status: "completed" | "no_show") => {
    if (!course?.id) return;

    try {
      const { error } = await supabase
        .from("planning_courses")
        .update({ status })
        .eq("id", course.id);

      if (error) throw error;

      toast.success(
        status === "completed" ? "Course marquée comme venue" : "Course marquée comme non-venue"
      );
      onClose();
    } catch (error: any) {
      console.error("Erreur mise à jour statut:", error);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  if (!course) return null;

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl bg-gradient-to-br from-purple-950 to-indigo-950 border-l border-purple-500/30 overflow-y-auto shadow-3d-strong">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center justify-between">
            <span>Détails de la course</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-purple-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Button>
          </SheetTitle>
          <SheetDescription className="text-purple-300">
            Informations complètes sur le client et la course
          </SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-purple-300">Chargement...</div>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Informations de la course */}
            <div className="bg-purple-900/20 rounded-lg p-4 border border-purple-500/30">
              <h3 className="text-lg font-semibold text-white mb-4">Informations de la course</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-purple-200">
                  <Clock className="h-4 w-4" />
                  <span>
                    {course.scheduled_time || "Heure non définie"} -{" "}
                    {course.scheduled_date
                      ? formatDateFr(course.scheduled_date)
                      : "Date non définie"}
                  </span>
                </div>
                {course.pickup_address && (
                  <div className="flex items-start gap-2 text-purple-200">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <span>{formatTitleCase(course.pickup_address)}</span>
                  </div>
                )}
                {course.dropoff_address && (
                  <div className="flex items-start gap-2 text-purple-200">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <span>Destination: {formatTitleCase(course.dropoff_address)}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-3">
                  <Badge
                    variant="outline"
                    className={
                      course.status === "completed"
                        ? "border-green-500 text-green-400"
                        : course.status === "no_show"
                        ? "border-red-500 text-red-400"
                        : "border-purple-500 text-purple-400"
                    }
                  >
                    {course.status === "completed"
                      ? "Venue"
                      : course.status === "no_show"
                      ? "Non-venue"
                      : "Planifiée"}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Informations du client */}
            {client && (
              <div className="bg-purple-900/20 rounded-lg p-4 border border-purple-500/30">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Informations client
                </h3>
                <div className="space-y-3 text-sm">
                  {(client.nom || client.prenom || client.raison_sociale) && (
                    <div className="text-white font-semibold">
                      {client.raison_sociale ? formatTitleCase(client.raison_sociale) : `${client.prenom ? formatTitleCase(client.prenom) : ''} ${client.nom ? formatNomFamille(client.nom) : ''}`.trim() || (client.name ? formatTitleCase(client.name) : 'Client')}
                    </div>
                  )}
                  {client.tel && (
                    <div className="flex items-center gap-2 text-purple-200">
                      <Phone className="h-4 w-4" />
                      <span>{client.tel}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`tel:${client.tel}`)}
                        className="ml-auto border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                      >
                        Appeler
                      </Button>
                    </div>
                  )}
                  {client.email && (
                    <div className="flex items-center gap-2 text-purple-200">
                      <Mail className="h-4 w-4" />
                      <span>{client.email}</span>
                    </div>
                  )}
                  {(client.adresse || (client.code_postal && client.ville)) && (
                    <div className="flex items-start gap-2 text-purple-200">
                      <MapPin className="h-4 w-4 mt-0.5" />
                      <span>
                        {client.adresse ? formatTitleCase(client.adresse) : ''}
                        {client.adresse && (client.code_postal || client.ville) && ', '}
                        {client.code_postal && client.ville 
                          ? `${client.code_postal} ${formatTitleCase(client.ville)}`
                          : client.code_postal || (client.ville ? formatTitleCase(client.ville) : '')}
                      </span>
                    </div>
                  )}
                  {/* Fallback pour les anciennes colonnes (name, phone, address) */}
                  {!client.tel && client.phone && (
                    <div className="flex items-center gap-2 text-purple-200">
                      <Phone className="h-4 w-4" />
                      <span>{client.phone}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`tel:${client.phone}`)}
                        className="ml-auto border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                      >
                        Appeler
                      </Button>
                    </div>
                  )}
                  {!client.adresse && client.address && (
                    <div className="flex items-start gap-2 text-purple-200">
                      <MapPin className="h-4 w-4 mt-0.5" />
                      <span>{formatTitleCase(client.address)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notes */}
            {notes.length > 0 && (
              <div className="bg-purple-900/20 rounded-lg p-4 border border-purple-500/30">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <StickyNote className="h-5 w-5" />
                  Notes récentes
                </h3>
                <div className="space-y-3">
                  {notes.map((note) => (
                    <motion.div
                      key={note.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-purple-800/20 rounded p-3 border border-purple-500/20"
                    >
                      <div className="text-sm text-white font-semibold mb-1">
                        {note.title}
                      </div>
                      {note.description && (
                        <div className="text-xs text-purple-200">{note.description}</div>
                      )}
                      <div className="text-xs text-purple-400 mt-2">
                        {formatDateFr(note.created_at)}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Notes du client */}
            {client?.notes && (
              <div className="bg-purple-900/20 rounded-lg p-4 border border-purple-500/30">
                <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                  <StickyNote className="h-5 w-5" />
                  Notes client
                </h3>
                <div className="text-sm text-purple-200 whitespace-pre-wrap">
                  {client.notes}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-purple-500/20">
              {(client?.tel || client?.phone) && (
                <Button
                  onClick={() => {
                    window.location.href = `tel:${client.tel || client.phone}`;
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-3d-strong"
                >
                  <Phone className="mr-2 h-4 w-4" />
                  Appeler
                </Button>
              )}
              <Button
                onClick={() => handleMarkStatus("completed")}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-3d-strong"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Marquer venue
              </Button>
              <Button
                onClick={() => handleMarkStatus("no_show")}
                variant="outline"
                className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10 shadow-3d-strong"
              >
                <XCircle className="mr-2 h-4 w-4" />
                Marquer non-venue
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
