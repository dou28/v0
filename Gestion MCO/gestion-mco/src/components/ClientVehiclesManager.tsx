import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Car,
  Plus,
  Edit,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Vehicle } from "./ClientContext";
import { toast } from "sonner";

interface ClientVehiclesManagerProps {
  clientId: string;
  vehicles: Vehicle[];
  onAddVehicle: (vehicle: Omit<Vehicle, "id" | "dateAjout">) => void;
  onUpdateVehicle: (vehicleId: string, vehicle: Partial<Vehicle>) => void;
  onDeleteVehicle: (vehicleId: string) => void;
}

export function ClientVehiclesManager({
  clientId,
  vehicles,
  onAddVehicle,
  onUpdateVehicle,
  onDeleteVehicle,
}: ClientVehiclesManagerProps) {
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({});

  const handleAddVehicle = () => {
    if (newVehicle.immatriculation && newVehicle.marque && newVehicle.modele && newVehicle.annee) {
      onAddVehicle({
        immatriculation: newVehicle.immatriculation,
        marque: newVehicle.marque,
        modele: newVehicle.modele,
        annee: newVehicle.annee,
        vin: newVehicle.vin,
        client_id: clientId
      });
      setNewVehicle({});
      setShowAddVehicle(false);
    } else {
      toast.error("Veuillez remplir tous les champs obligatoires");
    }
  };

  const handleUpdateVehicle = () => {
    if (selectedVehicle && newVehicle.immatriculation && newVehicle.marque && newVehicle.modele) {
      onUpdateVehicle(selectedVehicle.id, newVehicle);
      setNewVehicle({});
      setSelectedVehicle(null);
      setShowAddVehicle(false);
      toast.success("Véhicule modifié");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Car className="h-5 w-5 text-muted-foreground" />
          <Label className="text-muted-foreground">Véhicules du client</Label>
          <Badge variant="secondary">{vehicles.length}</Badge>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSelectedVehicle(null);
            setNewVehicle({});
            setShowAddVehicle(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un véhicule
        </Button>
      </div>

      {vehicles.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          <Car className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Aucun véhicule enregistré</p>
        </Card>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {vehicles.map((vehicle) => (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <Card className="p-4 glass-morphism">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="font-mono">
                          {vehicle.immatriculation}
                        </Badge>
                        <span>
                          {vehicle.marque} {vehicle.modele}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Année: {vehicle.annee}
                        {vehicle.vin && ` • VIN: ${vehicle.vin}`}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSelectedVehicle(vehicle);
                          setNewVehicle(vehicle);
                          setShowAddVehicle(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onDeleteVehicle(vehicle.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add/Edit Vehicle Dialog */}
      <Dialog open={showAddVehicle} onOpenChange={setShowAddVehicle}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>
              {selectedVehicle ? "Modifier le véhicule" : "Ajouter un véhicule"}
            </DialogTitle>
            <DialogDescription>
              Renseignez les informations du véhicule
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="immatriculation">Immatriculation *</Label>
              <Input
                id="immatriculation"
                placeholder="AB-123-CD"
                value={newVehicle.immatriculation || ""}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, immatriculation: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="marque">Marque *</Label>
                <Input
                  id="marque"
                  placeholder="Renault"
                  value={newVehicle.marque || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, marque: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="modele">Modèle *</Label>
                <Input
                  id="modele"
                  placeholder="Clio"
                  value={newVehicle.modele || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, modele: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="annee">Année *</Label>
                <Input
                  id="annee"
                  placeholder="2020"
                  value={newVehicle.annee || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, annee: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vin">VIN (optionnel)</Label>
                <Input
                  id="vin"
                  placeholder="VF1XXXXXXXXX12345"
                  value={newVehicle.vin || ""}
                  onChange={(e) => setNewVehicle({ ...newVehicle, vin: e.target.value })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddVehicle(false);
                setSelectedVehicle(null);
                setNewVehicle({});
              }}
            >
              Annuler
            </Button>
            <Button
              onClick={selectedVehicle ? handleUpdateVehicle : handleAddVehicle}
              className="shadow-3d-strong"
            >
              {selectedVehicle ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
