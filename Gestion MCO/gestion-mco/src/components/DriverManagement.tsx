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
  UserCircle2,
  Search,
  Loader2,
  Eye,
  Phone,
  Mail,
  Calendar,
  MapPin,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Car,
} from "lucide-react";
import { toast } from "sonner";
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
import { useData } from "../contexts/DataContext";
import { formatDateFr } from "@/utils/formatters";

interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  licenseNumber: string;
  licenseExpiry?: string;
  dateOfBirth?: string;
  birthPlace?: string;
  address?: string;
  status: "active" | "inactive" | "on_leave";
  assignedVehicle?: string;
  notes?: string;
  createdAt?: string;
}

// Fonction pour formater avec première lettre de chaque mot en majuscule (noms, prénoms)
const formatCapitalize = (value: string): string => {
  if (!value) return value;
  return value
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};

// Fonction pour formater les téléphones avec espaces tous les 2 chiffres
const formatPhone = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');
  return cleaned.match(/.{1,2}/g)?.join(' ') || cleaned;
};

export function DriverManagement() {
  const { vehicles } = useData();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Dialogues
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    licenseNumber: "",
    licenseExpiry: "",
    dateOfBirth: "",
    birthPlace: "",
    address: "",
    status: "active" as "active" | "inactive" | "on_leave",
    assignedVehicle: "",
    notes: "",
  });

  // Charger les chauffeurs
  const loadDrivers = async () => {
    try {
      setLoading(true);
      console.log("📡 Chargement des chauffeurs...");

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/drivers/list`,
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
      console.log("✅ Chauffeurs chargés:", data.drivers.length);
      setDrivers(data.drivers);
      setFilteredDrivers(data.drivers);
    } catch (error) {
      console.error("❌ Erreur:", error);
      toast.error("Impossible de charger les chauffeurs");
      setDrivers([]);
      setFilteredDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  // Filtrage
  useEffect(() => {
    let filtered = drivers;

    if (searchQuery) {
      filtered = filtered.filter(
        (d) =>
          d.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.licenseNumber.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterStatus !== "all") {
      filtered = filtered.filter((d) => d.status === filterStatus);
    }

    setFilteredDrivers(filtered);
  }, [searchQuery, filterStatus, drivers]);

  // Ajouter un chauffeur
  const handleAdd = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      licenseNumber: "",
      licenseExpiry: "",
      dateOfBirth: "",
      birthPlace: "",
      address: "",
      status: "active",
      assignedVehicle: "",
      notes: "",
    });
    setAddDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    if (!formData.firstName || !formData.lastName || !formData.licenseNumber) {
      toast.error("Prénom, nom et numéro de permis sont requis");
      return;
    }

    try {
      console.log("➕ Création chauffeur:", formData.firstName, formData.lastName);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/drivers/create`,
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

      toast.success(
        `Chauffeur ${formData.firstName} ${formData.lastName} créé avec succès !`
      );
      setAddDialogOpen(false);
      await loadDrivers();
    } catch (error) {
      console.error("❌ Erreur création:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la création"
      );
    }
  };

  // Voir un chauffeur
  const handleView = (driver: Driver) => {
    setSelectedDriver(driver);
    setViewDialogOpen(true);
  };

  // Éditer un chauffeur
  const handleEdit = (driver: Driver) => {
    setSelectedDriver(driver);
    setFormData({
      firstName: driver.firstName,
      lastName: driver.lastName,
      email: driver.email || "",
      phone: driver.phone || "",
      licenseNumber: driver.licenseNumber,
      licenseExpiry: driver.licenseExpiry || "",
      dateOfBirth: driver.dateOfBirth || "",
      birthPlace: driver.birthPlace || "",
      address: driver.address || "",
      status: driver.status,
      assignedVehicle: driver.assignedVehicle || "",
      notes: driver.notes || "",
    });
    setEditDialogOpen(true);
  };

  const handleSubmitEdit = async () => {
    if (!selectedDriver) return;

    if (!formData.firstName || !formData.lastName || !formData.licenseNumber) {
      toast.error("Prénom, nom et numéro de permis sont requis");
      return;
    }

    try {
      console.log("✏️ Modification chauffeur:", selectedDriver.id);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/drivers/${selectedDriver.id}`,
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

      toast.success("Chauffeur modifié avec succès !");
      setEditDialogOpen(false);
      await loadDrivers();
    } catch (error) {
      console.error("❌ Erreur modification:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification"
      );
    }
  };

  // Supprimer un chauffeur
  const handleDelete = async (driver: Driver) => {
    const confirmed = confirm(
      `⚠️ SUPPRIMER ${driver.firstName} ${driver.lastName} ?\n\n` +
        `Permis: ${driver.licenseNumber}\n\n` +
        `Cette action est IRRÉVERSIBLE !`
    );

    if (!confirmed) return;

    try {
      console.log("🗑️ Suppression chauffeur:", driver.id);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/drivers/${driver.id}`,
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

      toast.success(
        `${driver.firstName} ${driver.lastName} supprimé`
      );
      await loadDrivers();
    } catch (error) {
      console.error("❌ Erreur suppression:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la suppression"
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Actif
          </Badge>
        );
      case "inactive":
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Inactif
          </Badge>
        );
      case "on_leave":
        return (
          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
            <Calendar className="h-3 w-3 mr-1" />
            En congé
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Chargement des chauffeurs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des chauffeurs</h2>
          <p className="text-muted-foreground">
            Gérez vos chauffeurs et leurs informations
          </p>
        </div>
        <Button onClick={handleAdd} className="shadow-3d-strong">
          <Plus className="mr-2 h-4 w-4" />
          Nouveau chauffeur
        </Button>
      </div>

      {/* Filtres */}
      <Card className="p-4 glass-card">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un chauffeur..."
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
              <SelectItem value="active">Actif</SelectItem>
              <SelectItem value="inactive">Inactif</SelectItem>
              <SelectItem value="on_leave">En congé</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/20">
              <UserCircle2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{drivers.length}</p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-500/20">
              <CheckCircle2 className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Actifs</p>
              <p className="text-2xl font-bold">
                {drivers.filter((d) => d.status === "active").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-yellow-500/20">
              <Calendar className="h-6 w-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">En congé</p>
              <p className="text-2xl font-bold">
                {drivers.filter((d) => d.status === "on_leave").length}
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
              <p className="text-sm text-muted-foreground">Assignés</p>
              <p className="text-2xl font-bold">
                {drivers.filter((d) => d.assignedVehicle).length}
              </p>
            </div>
          </div>
        </Card3D>
      </div>

      {/* Grille des chauffeurs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredDrivers.length === 0 ? (
            <div className="col-span-full text-center p-12 text-muted-foreground">
              Aucun chauffeur trouvé
            </div>
          ) : (
            filteredDrivers.map((driver, index) => (
              <motion.div
                key={driver.id}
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
                        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-lg font-bold text-white">
                          {driver.firstName.charAt(0)}
                          {driver.lastName.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">
                            {driver.firstName} {driver.lastName}
                          </h3>
                          <p className="text-xs text-muted-foreground font-mono">
                            {driver.licenseNumber}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Statut */}
                    <div>{getStatusBadge(driver.status)}</div>

                    {/* Informations */}
                    <div className="space-y-2 text-sm">
                      {driver.email && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="h-4 w-4" />
                          <span className="truncate">{driver.email}</span>
                        </div>
                      )}
                      {driver.phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-4 w-4" />
                          <span>{driver.phone}</span>
                        </div>
                      )}
                      {driver.assignedVehicle && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Car className="h-4 w-4" />
                          <span className="truncate">Véhicule assigné</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 border-t border-border/50">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleView(driver)}
                        className="flex-1 hover:bg-blue-500/10 hover:text-blue-400"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(driver)}
                        className="flex-1 hover:bg-yellow-500/10 hover:text-yellow-400"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(driver)}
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
            <DialogTitle>Détails du chauffeur</DialogTitle>
            <DialogDescription>
              Informations complètes sur {selectedDriver?.firstName}{" "}
              {selectedDriver?.lastName}
            </DialogDescription>
          </DialogHeader>
          {selectedDriver && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-accent/50">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-2xl font-bold text-white">
                  {selectedDriver.firstName.charAt(0)}
                  {selectedDriver.lastName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-bold">
                    {selectedDriver.firstName} {selectedDriver.lastName}
                  </h3>
                  {getStatusBadge(selectedDriver.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="text-sm">
                    {selectedDriver.email || "Non renseigné"}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Téléphone</Label>
                  <p className="text-sm">
                    {selectedDriver.phone || "Non renseigné"}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">
                    Numéro de permis
                  </Label>
                  <p className="text-sm font-mono">
                    {selectedDriver.licenseNumber}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">
                    Expiration permis
                  </Label>
                  <p className="text-sm">
                    {selectedDriver.licenseExpiry
                      ? formatDateFr(selectedDriver.licenseExpiry)
                      : "Non renseignée"}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">
                    Date de naissance
                  </Label>
                  <p className="text-sm">
                    {selectedDriver.dateOfBirth
                      ? formatDateFr(selectedDriver.dateOfBirth)
                      : "Non renseignée"}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">
                    Véhicule assigné
                  </Label>
                  <p className="text-sm">
                    {selectedDriver.assignedVehicle || "Aucun"}
                  </p>
                </div>
              </div>

              {selectedDriver.address && (
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Adresse</Label>
                  <p className="text-sm">{selectedDriver.address}</p>
                </div>
              )}

              {selectedDriver.notes && (
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Notes</Label>
                  <p className="text-sm">{selectedDriver.notes}</p>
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
            <DialogTitle>Nouveau chauffeur</DialogTitle>
            <DialogDescription>
              Ajouter un nouveau chauffeur au système
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-firstName">Prénom *</Label>
                <Input
                  id="add-firstName"
                  value={formData.firstName}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: formatCapitalize(e.target.value) })
                  }
                  placeholder="Jean"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-lastName">Nom *</Label>
                <Input
                  id="add-lastName"
                  value={formData.lastName}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: formatCapitalize(e.target.value) })
                  }
                  placeholder="Dupont"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-email">Email</Label>
                <Input
                  id="add-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="jean.dupont@email.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-phone">Téléphone</Label>
                <Input
                  id="add-phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: formatPhone(e.target.value) })
                  }
                  placeholder="06 00 00 00 00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-license">Numéro de permis *</Label>
                <Input
                  id="add-license"
                  value={formData.licenseNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, licenseNumber: e.target.value })
                  }
                  placeholder="123456789"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-licenseExpiry">Expiration permis</Label>
                <Input
                  id="add-licenseExpiry"
                  type="date"
                  value={formData.licenseExpiry}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licenseExpiry: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="add-dob">Date de naissance</Label>
                <Input
                  id="add-dob"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) =>
                    setFormData({ ...formData, dateOfBirth: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-birthPlace">Lieu de naissance</Label>
                <Input
                  id="add-birthPlace"
                  value={formData.birthPlace}
                  onChange={(e) =>
                    setFormData({ ...formData, birthPlace: formatCapitalize(e.target.value) })
                  }
                  placeholder="Paris"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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
                    <SelectItem value="active">Actif</SelectItem>
                    <SelectItem value="inactive">Inactif</SelectItem>
                    <SelectItem value="on_leave">En congé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-vehicle">Véhicule assigné</Label>
                <Select
                  value={formData.assignedVehicle}
                  onValueChange={(value) =>
                    setFormData({ ...formData, assignedVehicle: value })
                  }
                >
                  <SelectTrigger id="add-vehicle">
                    <SelectValue placeholder="Sélectionner un véhicule" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Aucun</SelectItem>
                    {vehicles.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.marque} {vehicle.modele} ({vehicle.immatriculation})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-address">Adresse</Label>
              <Input
                id="add-address"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                placeholder="123 Rue de la Paix, 75001 Paris"
              />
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
            <DialogTitle>Modifier le chauffeur</DialogTitle>
            <DialogDescription>
              Modifier les informations de {selectedDriver?.firstName}{" "}
              {selectedDriver?.lastName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-firstName">Prénom *</Label>
                <Input
                  id="edit-firstName"
                  value={formData.firstName}
                  onChange={(e) =>
                    setFormData({ ...formData, firstName: formatCapitalize(e.target.value) })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-lastName">Nom *</Label>
                <Input
                  id="edit-lastName"
                  value={formData.lastName}
                  onChange={(e) =>
                    setFormData({ ...formData, lastName: formatCapitalize(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-phone">Téléphone</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: formatPhone(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-license">Numéro de permis *</Label>
                <Input
                  id="edit-license"
                  value={formData.licenseNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, licenseNumber: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-licenseExpiry">Expiration permis</Label>
                <Input
                  id="edit-licenseExpiry"
                  type="date"
                  value={formData.licenseExpiry}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      licenseExpiry: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-dob">Date de naissance</Label>
                <Input
                  id="edit-dob"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) =>
                    setFormData({ ...formData, dateOfBirth: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-birthPlace">Lieu de naissance</Label>
                <Input
                  id="edit-birthPlace"
                  value={formData.birthPlace}
                  onChange={(e) =>
                    setFormData({ ...formData, birthPlace: formatCapitalize(e.target.value) })
                  }
                  placeholder="Paris"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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
                    <SelectItem value="active">Actif</SelectItem>
                    <SelectItem value="inactive">Inactif</SelectItem>
                    <SelectItem value="on_leave">En congé</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-vehicle">Véhicule assigné</Label>
                <Select
                  value={formData.assignedVehicle}
                  onValueChange={(value) =>
                    setFormData({ ...formData, assignedVehicle: value })
                  }
                >
                  <SelectTrigger id="edit-vehicle">
                    <SelectValue placeholder="Sélectionner un véhicule" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Aucun</SelectItem>
                    {vehicles.map((vehicle) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        {vehicle.marque} {vehicle.modele} ({vehicle.immatriculation})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-address">Adresse</Label>
              <Input
                id="edit-address"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
              />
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
