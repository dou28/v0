import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Car,
  Search,
  Loader2,
  Eye,
  Fuel,
  Calendar,
  Gauge,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateFr } from "@/utils/formatters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  licensePlate: string;
  year: number;
  color?: string;
  fuelType?: "essence" | "diesel" | "electric" | "hybrid";
  mileage?: number;
  status: "available" | "in_use" | "maintenance" | "out_of_service";
  lastMaintenance?: string;
  nextMaintenance?: string;
  location?: string;
  notes?: string;
  frontTireSize?: string;
  rearTireSize?: string;
  engineOilType?: string;
  engineOilCapacity?: string;
  createdAt?: string;
}

export function VehicleManagement() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Dialogues
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    brand: "",
    model: "",
    licensePlate: "",
    year: new Date().getFullYear(),
    color: "",
    finition: "",
    options: "",
    fuelType: "essence" as "essence" | "diesel" | "electric" | "hybrid",
    mileage: 0,
    status: "available" as "available" | "in_use" | "maintenance" | "out_of_service",
    lastMaintenance: "",
    nextMaintenance: "",
    location: "",
    notes: "",
    frontTireSize: "",
    rearTireSize: "",
    engineOilType: "",
    engineOilCapacity: "",
  });

  // Charger les véhicules
  const loadVehicles = async () => {
    try {
      setLoading(true);
      console.log("📡 Chargement des véhicules...");

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/vehicles/list`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Erreur lors du chargement");
      }

      const data = await response.json();
      console.log("✅ Véhicules chargés:", data.vehicles.length);
      setVehicles(data.vehicles);
      setFilteredVehicles(data.vehicles);
    } catch (error) {
      console.error("❌ Erreur:", error);
      toast.error("Impossible de charger les véhicules");
      setVehicles([]);
      setFilteredVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  // Filtrage
  useEffect(() => {
    let filtered = vehicles;

    if (searchQuery) {
      filtered = filtered.filter(
        (v) =>
          v.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.licensePlate.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((v) => v.status === filterStatus);
    }

    setFilteredVehicles(filtered);
  }, [searchQuery, filterStatus, vehicles]);

  // Ajouter un véhicule
  const handleAdd = () => {
    setFormData({
      brand: "",
      model: "",
      licensePlate: "",
      year: new Date().getFullYear(),
      color: "",
      fuelType: "essence",
      mileage: 0,
      status: "available",
      lastMaintenance: "",
      nextMaintenance: "",
      location: "",
      notes: "",
      frontTireSize: "",
      rearTireSize: "",
      engineOilType: "",
      engineOilCapacity: "",
    });
    setAddDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    if (!formData.brand || !formData.model || !formData.licensePlate) {
      toast.error("Marque, modèle et immatriculation sont requis");
      return;
    }

    try {
      console.log("➕ Création véhicule:", formData.licensePlate);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/vehicles/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de la création");
      }

      toast.success(`Véhicule ${formData.licensePlate} créé avec succès !`);
      setAddDialogOpen(false);
      await loadVehicles();
    } catch (error) {
      console.error("❌ Erreur création:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la création"
      );
    }
  };

  // Voir un véhicule
  const handleView = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setViewDialogOpen(true);
  };

  // Éditer un véhicule
  const handleEdit = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setFormData({
      brand: vehicle.brand,
      model: vehicle.model,
      licensePlate: vehicle.licensePlate,
      year: vehicle.year,
      color: vehicle.color || "",
      fuelType: vehicle.fuelType || "essence",
      mileage: vehicle.mileage || 0,
      status: vehicle.status,
      lastMaintenance: vehicle.lastMaintenance || "",
      nextMaintenance: vehicle.nextMaintenance || "",
      location: vehicle.location || "",
      notes: vehicle.notes || "",
      frontTireSize: vehicle.frontTireSize || "",
      rearTireSize: vehicle.rearTireSize || "",
      engineOilType: vehicle.engineOilType || "",
      engineOilCapacity: vehicle.engineOilCapacity || "",
    });
    setEditDialogOpen(true);
  };

  const handleSubmitEdit = async () => {
    if (!selectedVehicle) return;

    if (!formData.brand || !formData.model || !formData.licensePlate) {
      toast.error("Marque, modèle et immatriculation sont requis");
      return;
    }

    try {
      console.log("✏️ Modification véhicule:", selectedVehicle.id);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/vehicles/${selectedVehicle.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de la modification");
      }

      toast.success("Véhicule modifié avec succès !");
      setEditDialogOpen(false);
      await loadVehicles();
    } catch (error) {
      console.error("❌ Erreur modification:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification"
      );
    }
  };

  // Supprimer un véhicule
  const handleDelete = async (vehicle: Vehicle) => {
    const confirmed = confirm(
      `⚠️ SUPPRIMER ${vehicle.brand} ${vehicle.model} ?\n\n` +
        `Immatriculation: ${vehicle.licensePlate}\n\n` +
        `Cette action est IRRÉVERSIBLE !`
    );

    if (!confirmed) return;

    try {
      console.log("🗑️ Suppression véhicule:", vehicle.id);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/vehicles/${vehicle.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Erreur lors de la suppression");
      }

      toast.success(`${vehicle.brand} ${vehicle.model} supprimé`);
      await loadVehicles();
    } catch (error) {
      console.error("❌ Erreur suppression:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la suppression"
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Disponible
          </Badge>
        );
      case "in_use":
        return (
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            <Car className="h-3 w-3 mr-1" />
            En service
          </Badge>
        );
      case "maintenance":
        return (
          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
            <Wrench className="h-3 w-3 mr-1" />
            Maintenance
          </Badge>
        );
      case "out_of_service":
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Hors service
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getFuelIcon = (fuelType?: string) => {
    switch (fuelType) {
      case "electric":
        return "⚡";
      case "hybrid":
        return "🔋";
      case "diesel":
        return "🛢️";
      default:
        return "⛽";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Chargement des véhicules...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des véhicules</h2>
          <p className="text-muted-foreground">
            Gérez votre parc automobile
          </p>
        </div>
        <Button onClick={handleAdd} className="shadow-3d-strong">
          <Plus className="mr-2 h-4 w-4" />
          Nouveau véhicule
        </Button>
      </div>

      {/* Filtres */}
      <Card className="p-4 glass-card">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un véhicule..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filtrer par statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="available">Disponible</SelectItem>
              <SelectItem value="in_use">En service</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="out_of_service">Hors service</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/20">
              <Car className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{vehicles.length}</p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-500/20">
              <CheckCircle2 className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Disponibles</p>
              <p className="text-2xl font-bold">
                {vehicles.filter((v) => v.status === "available").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20">
              <Car className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">En service</p>
              <p className="text-2xl font-bold">
                {vehicles.filter((v) => v.status === "in_use").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-yellow-500/20">
              <Wrench className="h-6 w-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Maintenance</p>
              <p className="text-2xl font-bold">
                {vehicles.filter((v) => v.status === "maintenance").length}
              </p>
            </div>
          </div>
        </Card3D>
      </div>

      {/* Grille des véhicules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredVehicles.length === 0 ? (
            <div className="col-span-full text-center p-12 text-muted-foreground">
              Aucun véhicule trouvé
            </div>
          ) : (
            filteredVehicles.map((vehicle, index) => (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card3D className="glass-card p-6 h-full">
                  <div className="space-y-4">
                    {/* En-tête */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-2xl">
                          {getFuelIcon(vehicle.fuelType)}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">
                            {vehicle.brand} {vehicle.model}
                          </h3>
                          <p className="text-sm text-muted-foreground font-mono">
                            {vehicle.licensePlate}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Statut */}
                    <div>{getStatusBadge(vehicle.status)}</div>

                    {/* Informations */}
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>Année {vehicle.year}</span>
                      </div>
                      {vehicle.mileage !== undefined && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Gauge className="h-4 w-4" />
                          <span>{vehicle.mileage.toLocaleString()} km</span>
                        </div>
                      )}
                      {vehicle.location && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span className="truncate">{vehicle.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 border-t border-border/50">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleView(vehicle)}
                        className="flex-1 hover:bg-blue-500/10 hover:text-blue-400"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(vehicle)}
                        className="flex-1 hover:bg-yellow-500/10 hover:text-yellow-400"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(vehicle)}
                        className="flex-1 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card3D>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Dialog Voir */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="glass-card max-w-2xl">
          <DialogHeader>
            <DialogTitle>Détails du véhicule</DialogTitle>
            <DialogDescription>
              Informations complètes sur{" "}
              {selectedVehicle?.brand} {selectedVehicle?.model}
            </DialogDescription>
          </DialogHeader>
          {selectedVehicle && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-accent/50">
                <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-3xl">
                  {getFuelIcon(selectedVehicle.fuelType)}
                </div>
                <div>
                  <h3 className="text-xl font-bold">
                    {selectedVehicle.brand} {selectedVehicle.model}
                  </h3>
                  <p className="text-muted-foreground font-mono">
                    {selectedVehicle.licensePlate}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Statut</Label>
                  {getStatusBadge(selectedVehicle.status)}
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Année</Label>
                  <p className="text-sm">{selectedVehicle.year}</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Carburant</Label>
                  <p className="text-sm capitalize">{selectedVehicle.fuelType}</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Kilométrage</Label>
                  <p className="text-sm">
                    {selectedVehicle.mileage?.toLocaleString()} km
                  </p>
                </div>

                {selectedVehicle.color && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Couleur</Label>
                    <p className="text-sm capitalize">{selectedVehicle.color}</p>
                  </div>
                )}

                {selectedVehicle.location && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Localisation</Label>
                    <p className="text-sm">{selectedVehicle.location}</p>
                  </div>
                )}

                {selectedVehicle.lastMaintenance && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">
                      Dernière maintenance
                    </Label>
                    <p className="text-sm">
                      {formatDateFr(selectedVehicle.lastMaintenance)}
                    </p>
                  </div>
                )}

                {selectedVehicle.nextMaintenance && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">
                      Prochaine maintenance
                    </Label>
                    <p className="text-sm">
                      {new Date(selectedVehicle.nextMaintenance).toLocaleDateString(
                        "fr-FR"
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Section Pneus */}
              {(selectedVehicle.frontTireSize || selectedVehicle.rearTireSize) && (
                <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
                  <div className="flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-muted-foreground" />
                    <Label className="text-base font-semibold">Dimensions des pneus</Label>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {selectedVehicle.frontTireSize && (
                      <div className="space-y-1">
                        <Label className="text-muted-foreground">Pneus avant</Label>
                        <p className="text-sm font-mono">{selectedVehicle.frontTireSize}</p>
                      </div>
                    )}
                    
                    {selectedVehicle.rearTireSize && (
                      <div className="space-y-1">
                        <Label className="text-muted-foreground">Pneus arrière</Label>
                        <p className="text-sm font-mono">{selectedVehicle.rearTireSize}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Section Huile Moteur */}
              {(selectedVehicle.engineOilType || selectedVehicle.engineOilCapacity) && (
                <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
                  <div className="flex items-center gap-2">
                    <Fuel className="h-4 w-4 text-muted-foreground" />
                    <Label className="text-base font-semibold">Huile moteur</Label>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {selectedVehicle.engineOilType && (
                      <div className="space-y-1">
                        <Label className="text-muted-foreground">Type d'huile</Label>
                        <p className="text-sm font-mono">{selectedVehicle.engineOilType}</p>
                      </div>
                    )}
                    
                    {selectedVehicle.engineOilCapacity && (
                      <div className="space-y-1">
                        <Label className="text-muted-foreground">Capacité</Label>
                        <p className="text-sm font-mono">{selectedVehicle.engineOilCapacity}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedVehicle.notes && (
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Notes</Label>
                  <p className="text-sm">{selectedVehicle.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Ajouter */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="glass-card max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nouveau véhicule</DialogTitle>
            <DialogDescription>
              Ajouter un nouveau véhicule au parc automobile
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-brand">Marque *</Label>
                <Input
                  id="add-brand"
                  value={formData.brand}
                  onChange={(e) =>
                    setFormData({ ...formData, brand: e.target.value })
                  }
                  placeholder="Renault"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-model">Modèle *</Label>
                <Input
                  id="add-model"
                  value={formData.model}
                  onChange={(e) =>
                    setFormData({ ...formData, model: e.target.value })
                  }
                  placeholder="Clio"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-plate">Immatriculation *</Label>
                <Input
                  id="add-plate"
                  value={formData.licensePlate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licensePlate: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="AB-123-CD"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-year">Année</Label>
                <Input
                  id="add-year"
                  type="number"
                  value={formData.year}
                  onChange={(e) =>
                    setFormData({ ...formData, year: parseInt(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-fuel">Carburant</Label>
                <Select
                  value={formData.fuelType}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, fuelType: value })
                  }
                >
                  <SelectTrigger id="add-fuel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="essence">Essence</SelectItem>
                    <SelectItem value="diesel">Diesel</SelectItem>
                    <SelectItem value="electric">Électrique</SelectItem>
                    <SelectItem value="hybrid">Hybride</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-color">Couleur</Label>
                <Input
                  id="add-color"
                  value={formData.color}
                  onChange={(e) =>
                    setFormData({ ...formData, color: e.target.value })
                  }
                  placeholder="Blanc"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-mileage">Kilométrage</Label>
                <Input
                  id="add-mileage"
                  type="number"
                  value={formData.mileage}
                  onChange={(e) =>
                    setFormData({ ...formData, mileage: parseInt(e.target.value) })
                  }
                  placeholder="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-status">Statut</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger id="add-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Disponible</SelectItem>
                    <SelectItem value="in_use">En service</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_service">Hors service</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-location">Localisation</Label>
              <Input
                id="add-location"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                placeholder="Paris - Garage principal"
              />
            </div>

            {/* Section Pneus */}
            <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-muted-foreground" />
                <Label className="text-base font-semibold">Dimensions des pneus</Label>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="add-front-tire">Pneus avant</Label>
                  <Input
                    id="add-front-tire"
                    value={formData.frontTireSize}
                    onChange={(e) =>
                      setFormData({ ...formData, frontTireSize: e.target.value })
                    }
                    placeholder="205/55 R16"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 205/55 R16 91V</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="add-rear-tire">Pneus arrière</Label>
                  <Input
                    id="add-rear-tire"
                    value={formData.rearTireSize}
                    onChange={(e) =>
                      setFormData({ ...formData, rearTireSize: e.target.value })
                    }
                    placeholder="205/55 R16"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 225/45 R17 94W</p>
                </div>
              </div>
            </div>

            {/* Section Huile Moteur */}
            <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
              <div className="flex items-center gap-2">
                <Fuel className="h-4 w-4 text-muted-foreground" />
                <Label className="text-base font-semibold">Huile moteur</Label>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="add-oil-type">Type d'huile</Label>
                  <Input
                    id="add-oil-type"
                    value={formData.engineOilType}
                    onChange={(e) =>
                      setFormData({ ...formData, engineOilType: e.target.value })
                    }
                    placeholder="5W30"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 5W30, 10W40, 0W20</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="add-oil-capacity">Capacité</Label>
                  <Input
                    id="add-oil-capacity"
                    value={formData.engineOilCapacity}
                    onChange={(e) =>
                      setFormData({ ...formData, engineOilCapacity: e.target.value })
                    }
                    placeholder="4.5 litres"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 4.5 litres, 5L</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-notes">Notes</Label>
              <Textarea
                id="add-notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Notes supplémentaires..."
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSubmitAdd} className="flex-1">
                <Save className="mr-2 h-4 w-4" />
                Créer
              </Button>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                <X className="mr-2 h-4 w-4" />
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Éditer */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="glass-card max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Modifier le véhicule</DialogTitle>
            <DialogDescription>
              Modifier les informations de{" "}
              {selectedVehicle?.brand} {selectedVehicle?.model}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-brand">Marque *</Label>
                <Input
                  id="edit-brand"
                  value={formData.brand}
                  onChange={(e) =>
                    setFormData({ ...formData, brand: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-model">Modèle *</Label>
                <Input
                  id="edit-model"
                  value={formData.model}
                  onChange={(e) =>
                    setFormData({ ...formData, model: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-plate">Immatriculation *</Label>
                <Input
                  id="edit-plate"
                  value={formData.licensePlate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licensePlate: e.target.value.toUpperCase(),
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-year">Année</Label>
                <Input
                  id="edit-year"
                  type="number"
                  value={formData.year}
                  onChange={(e) =>
                    setFormData({ ...formData, year: parseInt(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-fuel">Carburant</Label>
                <Select
                  value={formData.fuelType}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, fuelType: value })
                  }
                >
                  <SelectTrigger id="edit-fuel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="essence">Essence</SelectItem>
                    <SelectItem value="diesel">Diesel</SelectItem>
                    <SelectItem value="electric">Électrique</SelectItem>
                    <SelectItem value="hybrid">Hybride</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-color">Couleur</Label>
                <Input
                  id="edit-color"
                  value={formData.color}
                  onChange={(e) =>
                    setFormData({ ...formData, color: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-mileage">Kilométrage</Label>
                <Input
                  id="edit-mileage"
                  type="number"
                  value={formData.mileage}
                  onChange={(e) =>
                    setFormData({ ...formData, mileage: parseInt(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-status">Statut</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger id="edit-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Disponible</SelectItem>
                    <SelectItem value="in_use">En service</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="out_of_service">Hors service</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-location">Localisation</Label>
              <Input
                id="edit-location"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
              />
            </div>

            {/* Section Pneus */}
            <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-muted-foreground" />
                <Label className="text-base font-semibold">Dimensions des pneus</Label>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-front-tire">Pneus avant</Label>
                  <Input
                    id="edit-front-tire"
                    value={formData.frontTireSize}
                    onChange={(e) =>
                      setFormData({ ...formData, frontTireSize: e.target.value })
                    }
                    placeholder="205/55 R16"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 205/55 R16 91V</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-rear-tire">Pneus arrière</Label>
                  <Input
                    id="edit-rear-tire"
                    value={formData.rearTireSize}
                    onChange={(e) =>
                      setFormData({ ...formData, rearTireSize: e.target.value })
                    }
                    placeholder="205/55 R16"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 225/45 R17 94W</p>
                </div>
              </div>
            </div>

            {/* Section Huile Moteur */}
            <div className="space-y-3 p-4 border rounded-lg bg-accent/30">
              <div className="flex items-center gap-2">
                <Fuel className="h-4 w-4 text-muted-foreground" />
                <Label className="text-base font-semibold">Huile moteur</Label>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-oil-type">Type d'huile</Label>
                  <Input
                    id="edit-oil-type"
                    value={formData.engineOilType}
                    onChange={(e) =>
                      setFormData({ ...formData, engineOilType: e.target.value })
                    }
                    placeholder="5W30"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 5W30, 10W40, 0W20</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-oil-capacity">Capacité</Label>
                  <Input
                    id="edit-oil-capacity"
                    value={formData.engineOilCapacity}
                    onChange={(e) =>
                      setFormData({ ...formData, engineOilCapacity: e.target.value })
                    }
                    placeholder="4.5 litres"
                  />
                  <p className="text-xs text-muted-foreground">Exemple: 4.5 litres, 5L</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSubmitEdit} className="flex-1">
                <Save className="mr-2 h-4 w-4" />
                Enregistrer
              </Button>
              <Button
                variant="outline"
                onClick={() => setEditDialogOpen(false)}
              >
                <X className="mr-2 h-4 w-4" />
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}