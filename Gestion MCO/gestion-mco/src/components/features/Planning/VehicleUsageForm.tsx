import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Gauge, X } from "lucide-react";
import { toast } from "sonner";
import { VehicleUsageFormProps, Vehicle } from "./types";
import { formatKilometrage, formatTitleCase } from "@/utils/formatters";

export function VehicleUsageForm({
  open,
  onClose,
  organizationId,
  driverId,
}: VehicleUsageFormProps) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [kmBefore, setKmBefore] = useState<string>("");
  const [kmAfter, setKmAfter] = useState<string>("");
  const [date, setDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Charger les véhicules assignés au chauffeur
  useEffect(() => {
    if (!organizationId || !driverId || !open) return;

    const loadVehicles = async () => {
      try {
        // Récupérer le véhicule assigné au chauffeur depuis drivers
        let query = supabase
          .from("drivers")
          .select("vehicule");
        
        // Ajouter le filtre organization_id seulement si la colonne existe
        if (organizationId) {
          // On essaie avec organization_id, mais on gère l'erreur si la colonne n'existe pas
          query = query.eq("organization_id", organizationId);
        }
        
        const { data: driverData, error: driverError } = await query
          .eq("id", driverId || "")
          .limit(1)
          .single();

        if (driverError && driverError.code !== "PGRST116") {
          // Si l'erreur est due à organization_id manquant, on continue sans filtre
          if (driverError.message?.includes("organization_id") || driverError.code === "42703") {
            console.warn("Colonne organization_id manquante, chargement sans filtre");
            // Réessayer sans organization_id
            const { data: driverDataRetry, error: driverErrorRetry } = await supabase
              .from("drivers")
              .select("vehicule")
              .eq("id", driverId || "")
              .limit(1)
              .single();
            
            if (driverErrorRetry && driverErrorRetry.code !== "PGRST116") {
              throw driverErrorRetry;
            }
            
            if (driverDataRetry?.vehicule) {
              // Récupérer le véhicule sans filtre organization_id
              const { data: vehicleData, error: vehicleError } = await supabase
                .from("vehicles")
                .select("*")
                .eq("immatriculation", driverDataRetry.vehicule)
                .single();

              if (vehicleError && !vehicleError.message?.includes("organization_id")) {
                throw vehicleError;
              }

              if (vehicleData) {
                setVehicles([vehicleData]);
                setSelectedVehicleId(vehicleData.id);
                setKmBefore(vehicleData.kmActuel?.toString() || "0");
              }
            } else {
              // Charger tous les véhicules sans filtre
              const { data: allVehicles, error: allError } = await supabase
                .from("vehicles")
                .select("*");

              if (allError && !allError.message?.includes("organization_id")) {
                throw allError;
              }
              setVehicles(allVehicles || []);
            }
            return;
          } else {
            throw driverError;
          }
        }

        if (driverData?.vehicule) {
          // Récupérer le véhicule complet
          let vehicleQuery = supabase
            .from("vehicles")
            .select("*")
            .eq("immatriculation", driverData.vehicule);
          
          if (organizationId) {
            vehicleQuery = vehicleQuery.eq("organization_id", organizationId);
          }
          
          const { data: vehicleData, error: vehicleError } = await vehicleQuery.single();

          if (vehicleError && !vehicleError.message?.includes("organization_id") && vehicleError.code !== "PGRST116") {
            throw vehicleError;
          }

          if (vehicleData) {
            setVehicles([vehicleData]);
            setSelectedVehicleId(vehicleData.id);
            setKmBefore(vehicleData.kmActuel?.toString() || "0");
          }
        } else {
          // Si pas de véhicule assigné, charger tous les véhicules
          let allVehiclesQuery = supabase.from("vehicles").select("*");
          
          if (organizationId) {
            allVehiclesQuery = allVehiclesQuery.eq("organization_id", organizationId);
          }
          
          const { data: allVehicles, error: allError } = await allVehiclesQuery;

          if (allError && !allError.message?.includes("organization_id")) {
            throw allError;
          }
          setVehicles(allVehicles || []);
        }
      } catch (error: any) {
        console.error("Erreur chargement véhicules:", error);
        toast.error("Erreur lors du chargement des véhicules");
      }
    };

    loadVehicles();
  }, [organizationId, driverId, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId || !kmAfter || !organizationId) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    const kmBeforeNum = parseInt(kmBefore) || 0;
    const kmAfterNum = parseInt(kmAfter) || 0;

    if (kmAfterNum <= kmBeforeNum) {
      toast.error("Le kilométrage après doit être supérieur au kilométrage avant");
      return;
    }

    setLoading(true);
    try {
      // 1. Créer l'entrée dans vehicle_usage_logs
      const { error: logError } = await supabase
        .from("vehicle_usage_logs")
        .insert({
          organization_id: organizationId,
          vehicle_id: selectedVehicleId,
          driver_id: driverId,
          km_before: kmBeforeNum,
          km_after: kmAfterNum,
          usage_date: date,
          notes: notes || null,
        });

      if (logError) throw logError;

      // 2. Mettre à jour km_actuel dans vehicles (utiliser kmActuel en camelCase)
      const { error: updateError } = await supabase
        .from("vehicles")
        .update({ kmActuel: kmAfterNum })
        .eq("id", selectedVehicleId);

      if (updateError) throw updateError;

      toast.success("Kilométrage mis à jour avec succès");
      onClose();
      // Réinitialiser le formulaire
      setKmBefore(kmAfter);
      setKmAfter("");
      setNotes("");
    } catch (error: any) {
      console.error("Erreur mise à jour KM:", error);
      toast.error("Erreur lors de la mise à jour du kilométrage");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-gradient-to-br from-purple-950 to-indigo-950 border-purple-500/30 shadow-3d-strong">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Gauge className="h-5 w-5 text-purple-400" />
            Mise à jour du kilométrage
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Sélection du véhicule */}
          <div className="space-y-2">
            <Label htmlFor="vehicle" className="text-purple-200">
              Véhicule
            </Label>
            <select
              id="vehicle"
              value={selectedVehicleId}
              onChange={(e) => {
                setSelectedVehicleId(e.target.value);
                const vehicle = vehicles.find((v) => v.id === e.target.value);
                setKmBefore(vehicle?.kmActuel?.toString() || "0");
              }}
              className="flex h-10 w-full rounded-md border border-purple-500/30 bg-purple-900/20 px-3 py-2 text-sm text-white shadow-3d-strong"
              required
            >
              <option value="">Sélectionner un véhicule</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.immatriculation} - {vehicle.marque ? formatTitleCase(vehicle.marque) : ''} {vehicle.modele ? formatTitleCase(vehicle.modele) : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="date" className="text-purple-200">
              Date
            </Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-purple-900/20 border-purple-500/30 text-white shadow-3d-strong"
              required
            />
          </div>

          {/* KM Avant */}
          <div className="space-y-2">
            <Label htmlFor="kmBefore" className="text-purple-200">
              Kilométrage avant
            </Label>
            <div className="relative">
              <Input
                id="kmBefore"
                type="text"
                value={formatKilometrage(kmBefore)}
                className="bg-purple-900/20 border-purple-500/30 text-white shadow-3d-strong"
                required
                readOnly
              />
            </div>
          </div>

          {/* KM Après */}
          <div className="space-y-2">
            <Label htmlFor="kmAfter" className="text-purple-200">
              Kilométrage après *
            </Label>
            <Input
              id="kmAfter"
              type="number"
              value={kmAfter}
              onChange={(e) => setKmAfter(e.target.value)}
              className="bg-purple-900/20 border-purple-500/30 text-white shadow-3d-strong"
              required
              min={parseInt(kmBefore) + 1}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes" className="text-purple-200">
              Notes (optionnel)
            </Label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex min-h-[80px] w-full rounded-md border border-purple-500/30 bg-purple-900/20 px-3 py-2 text-sm text-white shadow-3d-strong resize-none"
              placeholder="Notes sur l'utilisation..."
            />
          </div>

          {/* Boutons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-purple-500/30 text-purple-200 hover:bg-purple-900/30"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-3d-strong"
            >
              {loading ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
