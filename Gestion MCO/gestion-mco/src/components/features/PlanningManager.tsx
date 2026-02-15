import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Calendar, Clock, MapPin, User, Plus } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { formatDateLongFr } from "@/utils/formatters";

export function PlanningManager() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Charger les courses (trips)
  useEffect(() => {
    const fetchTrips = async () => {
      try {
        setLoading(true);
        // On joint avec vehicles et drivers pour avoir les noms
        const { data, error } = await supabase
          .from('trips')
          .select(`
            *,
            vehicle:vehicles(immatriculation, marque, modele),
            driver:drivers(nom, prenom)
          `)
          .order('start_time', { ascending: true });

        if (error) {
           // Si table n'existe pas, fallback vide
           if (error.code === '42P01') {
             console.warn("Table trips introuvable");
             setTrips([]);
             return;
           }
           throw error;
        }

        if (data) {
          const mapped = data.map(t => ({
            id: t.id,
            time: new Date(t.start_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            duration: t.end_time ? "Calculé" : "En cours", // Simplifié
            driver: t.driver ? `${t.driver.prenom} ${t.driver.nom}` : "Non assigné",
            vehicle: t.vehicle ? `${t.vehicle.marque} ${t.vehicle.modele}` : "Non assigné",
            location: t.start_address || "Départ inconnu",
            status: t.status || "planned"
          }));
          setTrips(mapped);
        }
      } catch (error) {
        console.error("Erreur chargement planning:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "planned": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "ongoing": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "cancelled": return "bg-red-500/10 text-red-600 border-red-500/20";
      default: return "";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "completed": return "Terminé";
      case "planned": return "Planifié";
      case "ongoing": return "En cours";
      case "cancelled": return "Annulé";
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Planning</h2>
          <p className="text-muted-foreground">Gérez vos réservations et plannings</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowCreateDialog(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle réservation
          </Button>
        </motion.div>
      </div>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Nouvelle réservation</DialogTitle>
            <DialogDescription>Planifiez une nouvelle course ou intervention.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="vehicle" className="text-right">Véhicule</Label>
              <Select onValueChange={(v) => setNewTrip({...newTrip, vehicle_id: v})}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Choisir un véhicule" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.immatriculation} - {v.marque}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="driver" className="text-right">Chauffeur</Label>
              <Select onValueChange={(v) => setNewTrip({...newTrip, driver_id: v})}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Choisir un chauffeur" />
                </SelectTrigger>
                <SelectContent>
                  {drivers.map(d => (
                    <SelectItem key={d.id} value={d.id}>{d.prenom} {d.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="start" className="text-right">Départ</Label>
              <Input id="start" type="datetime-local" className="col-span-3" onChange={(e) => setNewTrip({...newTrip, start_time: e.target.value})} />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="end" className="text-right">Fin (Est.)</Label>
              <Input id="end" type="datetime-local" className="col-span-3" onChange={(e) => setNewTrip({...newTrip, end_time: e.target.value})} />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="address" className="text-right">Adresse</Label>
              <Input id="address" placeholder="Lieu de départ" className="col-span-3" onChange={(e) => setNewTrip({...newTrip, start_address: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCreateTrip}>Créer la réservation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Calendrier simplifié */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl">
                {formatDateLongFr(selectedDate)}
              </h3>
              <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                {trips.length} réservations
              </Badge>
            </div>

            <div className="space-y-3">
              {loading ? (
                <p className="text-center py-4">Chargement...</p>
              ) : trips.length > 0 ? (
                trips.map((appointment, index) => (
                <motion.div
                  key={appointment.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="p-4 hover:shadow-3d-strong transition-all group">
                    <div className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600">
                          <Clock className="h-5 w-5 text-white" />
                        </div>
                        <p className="text-sm font-medium mt-2">{appointment.time}</p>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              <p className="font-medium">{appointment.location}</p>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {appointment.driver}
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {appointment.vehicle}
                              </div>
                            </div>
                          </div>
                          <Badge className={getStatusColor(appointment.status)}>
                            {getStatusLabel(appointment.status)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))
              ) : (
                <p className="text-center text-muted-foreground py-8">Aucune course planifiée pour le moment.</p>
              )}
            </div>
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}
