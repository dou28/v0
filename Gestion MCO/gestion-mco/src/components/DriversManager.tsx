import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  X,
  User,
  Calendar,
  Phone,
  Mail,
  CreditCard,
  FileText,
  Stethoscope,
  Shield,
  GraduationCap,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card3D } from "./Card3D";
import { CustomFieldsEditor } from "./CustomFieldsEditor";
import { formatDateFr, formatNomFamille, formatTitleCase } from "@/utils/formatters";
import { ScrollArea } from "./ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { toast } from "sonner";
import { useData } from "../contexts/DataContext";

interface Driver {
  id: string;
  nom: string;
  prenom: string;
  date_naissance?: string; // Date de naissance
  lieu_naissance?: string; // Lieu de naissance
  tel: string;
  email: string;
  statut: "Disponible" | "En route" | "En congé" | "Indisponible";
  vehicule?: string;
  dateEntree: string; // Date d'entrée dans l'entreprise
  // Nouvelles informations
  visite_medicale: string; // Date de la prochaine visite médicale
  visite_sistel: string; // Date de la prochaine visite SISTEL
  isTaxi: boolean; // Est-ce un chauffeur de taxi ?
  fco_date?: string; // Date de validité de la FCO (Formation Continue Obligatoire)
  carte_pro_numero?: string; // Numéro de la carte professionnelle
  carte_pro_validite?: string; // Date de validité de la carte pro
  technical_json?: Record<string, any>; // Données techniques (FCO - Date de validité, Numéros Carte PRO, etc.)
  custom_fields?: Array<{ id: string; label: string; value: string }>; // Champs personnalisés
}

interface DriversManagerProps {
  userRole?: string;
}

// Fonction pour formater le nom en majuscules
const formatNom = (value: string): string => {
  return value.toUpperCase();
};

// Fonction pour formater le prénom (première lettre en majuscule)
const formatPrenom = (value: string): string => {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

// Fonction pour formater le téléphone : 0255996633 -> 02 55 99 66 33
const formatTelephone = (value: string): string => {
  // Retirer tous les espaces et caractères non numériques
  const cleaned = value.replace(/\D/g, "");
  
  // Si le numéro commence par 0, formater en groupes de 2 chiffres
  if (cleaned.startsWith("0") && cleaned.length === 10) {
    return cleaned.match(/.{1,2}/g)?.join(" ") || cleaned;
  }
  
  // Si le numéro commence par +33 ou 33, formater différemment
  if (cleaned.startsWith("33") && cleaned.length === 11) {
    const withoutCountry = cleaned.substring(2);
    return `+33 ${withoutCountry.match(/.{1,2}/g)?.join(" ") || withoutCountry}`;
  }
  
  // Pour les autres cas, formater par groupes de 2
  if (cleaned.length > 0) {
    return cleaned.match(/.{1,2}/g)?.join(" ") || cleaned;
  }
  
  return value;
};

export function DriversManager({ userRole }: DriversManagerProps = {}) {
  // Utiliser le contexte pour les chauffeurs et véhicules
  const { drivers, vehicles, addDriver, updateDriver, deleteDriver } = useData();

  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [showEditDriver, setShowEditDriver] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [newDriver, setNewDriver] = useState<Partial<Driver>>({
    statut: "Disponible",
  });
  const [customFields, setCustomFields] = useState<Array<{ id: string; label: string; value: string }>>([]);
  
  // CORRECTION: Pagination supprimée - utilisation du scroll à la place
  // const [currentPage, setCurrentPage] = useState(1);
  // const driversPerPage = 6;

  const filteredDrivers = drivers.filter((driver) => {
    const searchStr = searchQuery.toLowerCase();

    // Recherche de base (nom, prénom, email, immatriculation du véhicule)
    const basicMatch = (
      driver.nom.toLowerCase().includes(searchStr) ||
      driver.prenom.toLowerCase().includes(searchStr) ||
      driver.email.toLowerCase().includes(searchStr) ||
      driver.vehicule?.toLowerCase().includes(searchStr)
    );

    // Recherche dans les détails du véhicule assigné (marque, modèle)
    let vehicleMatch = false;
    if (driver.vehicule && vehicles && vehicles.length > 0) {
      const assignedVehicle = vehicles.find(v => v.immatriculation === driver.vehicule);
      if (assignedVehicle) {
        vehicleMatch = (
          assignedVehicle.marque?.toLowerCase().includes(searchStr) ||
          assignedVehicle.modele?.toLowerCase().includes(searchStr) ||
          assignedVehicle.immatriculation?.toLowerCase().includes(searchStr)
        );
      }
    }

    return basicMatch || vehicleMatch;
  });

  // CORRECTION: Suppression de la pagination - on affiche tous les chauffeurs avec scroll
  // const totalPages = Math.ceil(filteredDrivers.length / driversPerPage);
  // const startIndex = (currentPage - 1) * driversPerPage;
  // const endIndex = startIndex + driversPerPage;
  // const paginatedDrivers = filteredDrivers.slice(startIndex, endIndex);

  // Reset to page 1 when search changes - Plus nécessaire sans pagination
  // useEffect(() => {
  //   setCurrentPage(1);
  // }, [searchQuery]);

  const handleAddDriver = () => {
    // CORRECTION: Email n'est plus obligatoire (peut être null ou vide)
    if (newDriver.nom?.trim() && newDriver.prenom?.trim()) {
      const driver = {
        nom: formatNomFamille(newDriver.nom.trim()),
        prenom: formatTitleCase(newDriver.prenom.trim()),
        tel: newDriver.tel || "",
        email: newDriver.email?.trim() || null, // CORRECTION: Permettre null si email vide
        statut: newDriver.statut || "Disponible",
        vehicule: newDriver.vehicule || null,
        dateEntree: newDriver.dateEntree || null,
        visite_medicale: newDriver.visite_medicale || null,
        visite_sistel: newDriver.visite_sistel || null,
        isTaxi: newDriver.isTaxi || false,
        fco_date: newDriver.fco_date || null,
        carte_pro_numero: newDriver.carte_pro_numero || null,
        carte_pro_validite: newDriver.carte_pro_validite || null,
        custom_fields: customFields.length > 0 ? customFields : undefined,
      };
      addDriver(driver);
      setNewDriver({ statut: "Disponible" });
      setCustomFields([]);
      setShowAddDriver(false);
      // toast handled in context
    } else {
      toast.error('Veuillez remplir tous les champs obligatoires (Nom, Prénom)');
    }
  };

  const handleDeleteDriver = (id: string) => {
    deleteDriver(id);
    toast.success("Chauffeur supprimé");
  };

  const handleEditClick = (driver: Driver) => {
    // CORRECTION: S'assurer que toutes les données sont copiées, y compris technical_json
    const driverToEdit: Driver = {
      ...driver,
      technical_json: (driver as any)?.technical_json || undefined,
    };
    console.log('[DEBUG] 📝 Ouverture formulaire édition:', { 
      id: driverToEdit.id, 
      nom: driverToEdit.nom, 
      prenom: driverToEdit.prenom, 
      email: driverToEdit.email,
      hasTechnicalJson: !!(driverToEdit as any)?.technical_json
    });
    setEditingDriver(driverToEdit);
    setCustomFields(driver.custom_fields || []);
    setShowEditDriver(true);
    setSelectedDriver(null);
  };

  const handleUpdateDriver = () => {
    // CORRECTION: Email n'est plus obligatoire (peut être null ou vide)
    if (editingDriver && editingDriver.nom?.trim() && editingDriver.prenom?.trim()) {
      // CORRECTION: Convertir les chaînes vides en null pour les dates (compatibilité avec Zod)
      const normalizeDate = (date: string | undefined | null): string | null => {
        if (!date || date.trim() === '') return null;
        return date.trim();
      };

      const updatedDriver: Partial<Driver> = {
        nom: formatNomFamille(editingDriver.nom.trim()),
        prenom: formatTitleCase(editingDriver.prenom.trim()),
        tel: editingDriver.tel?.trim() || null, // CORRECTION: Utiliser ?. pour éviter l'erreur si tel est null
        email: editingDriver.email?.trim() || null, // CORRECTION: Utiliser ?. pour éviter l'erreur si email est null
        statut: editingDriver.statut || "Disponible",
        vehicule: editingDriver.vehicule || null,
        dateEntree: normalizeDate(editingDriver.dateEntree),
        visite_medicale: normalizeDate(editingDriver.visite_medicale),
        visite_sistel: normalizeDate(editingDriver.visite_sistel),
        isTaxi: editingDriver.isTaxi || false,
        fco_date: normalizeDate(editingDriver.fco_date),
        carte_pro_numero: editingDriver.carte_pro_numero?.trim() || null, // CORRECTION: Utiliser ?. pour éviter l'erreur
        carte_pro_validite: normalizeDate(editingDriver.carte_pro_validite),
        date_naissance: normalizeDate(editingDriver.date_naissance),
        lieu_naissance: editingDriver.lieu_naissance?.trim() || null, // CORRECTION: Utiliser ?. pour éviter l'erreur
        technical_json: (editingDriver as any)?.technical_json || null, // Conserver technical_json
        custom_fields: customFields.length > 0 ? customFields : undefined,
      };
      console.log('[DEBUG] 🔄 Mise à jour chauffeur:', { id: editingDriver.id, updatedDriver });
      
      // CORRECTION: Attendre la promesse et gérer les erreurs correctement
      updateDriver(editingDriver.id, updatedDriver)
        .then(() => {
          console.log('[DEBUG] ✅ Mise à jour réussie');
          setEditingDriver(null);
          setCustomFields([]);
          setShowEditDriver(false);
        })
        .catch((error) => {
          console.error('[DEBUG] ❌ Erreur mise à jour:', error);
          // Ne pas fermer le dialogue en cas d'erreur pour que l'utilisateur puisse corriger
          const errorMessage = error?.message || error?.error?.message || 'Erreur inconnue lors de la mise à jour';
          toast.error(`Erreur: ${errorMessage}`);
        });
    } else {
      console.warn('[DEBUG] ⚠️ Validation échouée:', {
        hasDriver: !!editingDriver,
        nom: editingDriver?.nom,
        prenom: editingDriver?.prenom,
        email: editingDriver?.email
      });
      toast.error('Veuillez remplir tous les champs obligatoires (Nom, Prénom)');
    }
  };

  const getStatusColor = (statut: Driver["statut"]) => {
    switch (statut) {
      case "Disponible":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "En route":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "En congé":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "Indisponible":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl tracking-tight">Chauffeurs</h2>
          <p className="text-muted-foreground">Gérez votre équipe de chauffeurs</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            className="shadow-3d-strong hover:glow-effect-strong"
            onClick={() => setShowAddDriver(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un chauffeur
          </Button>
        </motion.div>
      </div>

      {/* Search Bar */}
      <Card className="p-4 shadow-3d-strong glass-morphism border-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, email, véhicule..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 shadow-3d-strong"
          />
        </div>
      </Card>

      {/* Drivers Grid with Scroll */}
      <ScrollArea className="h-[calc(100vh-300px)] w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pr-4">
          {filteredDrivers.map((driver, index) => (
          <motion.div
            key={driver.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card3D intensity="medium">
              <Card className="overflow-hidden shadow-3d-strong border-2 hover:glow-effect-strong transition-all group">
                {/* Header */}
                <div className="relative h-24 overflow-hidden bg-gradient-to-br from-green-500 to-green-600">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <div className="absolute top-3 right-3">
                    <Badge variant="outline" className={`${getStatusColor(driver.statut)} backdrop-blur-sm`}>
                      {driver.statut}
                    </Badge>
                  </div>
                  {driver.isTaxi && (
                    <div className="absolute top-3 left-3">
                      <Badge className="bg-yellow-500/90 text-yellow-900 backdrop-blur-sm">
                        🚕 Taxi
                      </Badge>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
                      <User className="h-6 w-6" />
                    </div>
                    <div className="text-white">
                      <h3 className="font-medium">{formatTitleCase(driver.prenom)} {formatNomFamille(driver.nom)}</h3>
                      <p className="text-xs text-white/90">
                        Depuis le {driver.dateEntree ? new Date(driver.dateEntree).toLocaleDateString("fr-FR") : "N/A"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Informations */}
                <div className="p-4 space-y-3">
                  <div className="space-y-2 text-sm">
                    {driver.vehicule && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <FileText className="h-4 w-4" />
                        <span>Véhicule: {driver.vehicule}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{driver.tel}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{driver.email}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-3 border-t">
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="flex-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full shadow-3d-strong"
                        onClick={() => setSelectedDriver(driver)}
                      >
                        <Eye className="mr-2 h-4 w-4" />
                        Voir
                      </Button>
                    </motion.div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="shadow-3d-strong">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="shadow-3d-strong">
                        <DropdownMenuItem onClick={() => handleEditClick(driver)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteDriver(driver.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </Card>
            </Card3D>
          </motion.div>
        ))}
        </div>
      </ScrollArea>

      {/* Empty State */}
      {filteredDrivers.length === 0 && (
        <Card className="p-12 text-center shadow-3d-strong glass-morphism border-2">
          <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">
            {searchQuery ? "Aucun chauffeur trouvé" : "Aucun chauffeur pour le moment"}
          </p>
          {!searchQuery && (
            <Button
              className="mt-4 shadow-3d-strong hover:glow-effect-strong"
              onClick={() => setShowAddDriver(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajouter un chauffeur
            </Button>
          )}
        </Card>
      )}

      {/* Add Driver Dialog */}
      <Dialog open={showAddDriver} onOpenChange={setShowAddDriver}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-visible">
          <DialogHeader>
            <DialogTitle>Ajouter un nouveau chauffeur</DialogTitle>
            <DialogDescription>
              Renseignez les informations du chauffeur
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nom">Nom *</Label>
                <Input
                  id="nom"
                  placeholder="Dupont"
                  value={newDriver.nom || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, nom: formatNom(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prenom">Prénom *</Label>
                <Input
                  id="prenom"
                  placeholder="Jean"
                  value={newDriver.prenom || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, prenom: formatPrenom(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date_naissance">Date de naissance</Label>
                <Input
                  id="date_naissance"
                  type="date"
                  lang="fr"
                  value={newDriver.date_naissance || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, date_naissance: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lieu_naissance">Lieu de naissance</Label>
                <Input
                  id="lieu_naissance"
                  placeholder="Paris"
                  value={newDriver.lieu_naissance || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, lieu_naissance: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="tel">Téléphone</Label>
                <Input
                  id="tel"
                  placeholder="06 12 34 56 78"
                  value={newDriver.tel || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, tel: formatTelephone(e.target.value) })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="j.dupont@fleet.com"
                  value={newDriver.email || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, email: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicule">Véhicule assigné</Label>
                <select
                  id="vehicule"
                  value={newDriver.vehicule || "none"}
                  onChange={(e) => setNewDriver({ ...newDriver, vehicule: e.target.value === "none" ? "" : e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-3d-strong focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="none">Aucun véhicule</option>
                  {vehicles && vehicles.length > 0 ? (
                    vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.immatriculation}>
                        {vehicle.marque} {vehicle.modele} ({vehicle.immatriculation})
                      </option>
                    ))
                  ) : (
                    <option value="none" disabled>Aucun véhicule disponible</option>
                  )}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateEntree">Date d'entrée</Label>
                <Input
                  id="dateEntree"
                  type="date"
                  value={newDriver.dateEntree || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, dateEntree: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="visite_medicale">Prochaine visite médicale</Label>
                <Input
                  id="visite_medicale"
                  type="date"
                  lang="fr"
                  value={newDriver.visite_medicale || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, visite_medicale: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="visite_sistel">Prochaine visite SISTEL</Label>
                <Input
                  id="visite_sistel"
                  type="date"
                  lang="fr"
                  value={newDriver.visite_sistel || ""}
                  onChange={(e) => setNewDriver({ ...newDriver, visite_sistel: e.target.value })}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isTaxi"
                  checked={newDriver.isTaxi || false}
                  onChange={(e) => setNewDriver({ ...newDriver, isTaxi: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="isTaxi">Chauffeur de taxi</Label>
              </div>
            </div>

            {newDriver.isTaxi && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fco_date">Date de validité FCO</Label>
                    <Input
                      id="fco_date"
                      type="date"
                      lang="fr"
                      value={newDriver.fco_date || ""}
                      onChange={(e) => setNewDriver({ ...newDriver, fco_date: e.target.value })}
                      className="shadow-3d-strong"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="carte_pro_numero">Numéro carte pro</Label>
                    <Input
                      id="carte_pro_numero"
                      placeholder="T-75-2024-12345"
                      value={newDriver.carte_pro_numero || ""}
                      onChange={(e) => setNewDriver({ ...newDriver, carte_pro_numero: e.target.value })}
                      className="shadow-3d-strong"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="carte_pro_validite">Date de validité carte pro</Label>
                  <Input
                    id="carte_pro_validite"
                    type="date"
                    lang="fr"
                    value={newDriver.carte_pro_validite || ""}
                    onChange={(e) => setNewDriver({ ...newDriver, carte_pro_validite: e.target.value })}
                    className="shadow-3d-strong"
                  />
                </div>
              </>
            )}

            <CustomFieldsEditor
              fields={customFields}
              onChange={setCustomFields}
              userRole={userRole}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowAddDriver(false);
              setCustomFields([]);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleAddDriver}
              disabled={!newDriver.nom?.trim() || !newDriver.prenom?.trim()}
              // CORRECTION: Email n'est plus obligatoire pour l'ajout
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Driver Dialog */}
      <Dialog open={showEditDriver} onOpenChange={setShowEditDriver}>
        <DialogContent className="shadow-3d-strong max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-visible">
          <DialogHeader>
            <DialogTitle>Modifier le chauffeur</DialogTitle>
            <DialogDescription>
              Modifiez les informations du chauffeur
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-nom">Nom *</Label>
                <Input
                  id="edit-nom"
                  placeholder="Dupont"
                  value={editingDriver?.nom || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, nom: formatNom(e.target.value) } : null)}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-prenom">Prénom *</Label>
                <Input
                  id="edit-prenom"
                  placeholder="Jean"
                  value={editingDriver?.prenom || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, prenom: formatPrenom(e.target.value) } : null)}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-date_naissance">Date de naissance</Label>
                <Input
                  id="edit-date_naissance"
                  type="date"
                  lang="fr"
                  value={editingDriver?.date_naissance || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, date_naissance: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-lieu_naissance">Lieu de naissance</Label>
                <Input
                  id="edit-lieu_naissance"
                  placeholder="Paris"
                  value={editingDriver?.lieu_naissance || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, lieu_naissance: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-tel">Téléphone</Label>
                <Input
                  id="edit-tel"
                  placeholder="06 12 34 56 78"
                  value={editingDriver?.tel || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, tel: formatTelephone(e.target.value) } : null)}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  placeholder="j.dupont@fleet.com"
                  value={editingDriver?.email || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, email: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-statut">Statut</Label>
                <select
                  id="edit-statut"
                  value={editingDriver?.statut || "Disponible"}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, statut: e.target.value as Driver["statut"] } : null)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-3d-strong"
                >
                  <option value="Disponible">Disponible</option>
                  <option value="En route">En route</option>
                  <option value="En congé">En congé</option>
                  <option value="Indisponible">Indisponible</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-vehicule">Véhicule assigné</Label>
                <select
                  id="edit-vehicule"
                  value={editingDriver?.vehicule || "none"}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, vehicule: e.target.value === "none" ? "" : e.target.value } : null)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-3d-strong focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="none">Aucun véhicule</option>
                  {vehicles && vehicles.length > 0 ? (
                    vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.immatriculation}>
                        {vehicle.marque} {vehicle.modele} ({vehicle.immatriculation})
                      </option>
                    ))
                  ) : (
                    <option value="none" disabled>Aucun véhicule disponible</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-dateEntree">Date d'entrée</Label>
                <Input
                  id="edit-dateEntree"
                  type="date"
                  lang="fr"
                  value={editingDriver?.dateEntree || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, dateEntree: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-visite_medicale">Prochaine visite médicale</Label>
                <Input
                  id="edit-visite_medicale"
                  type="date"
                  lang="fr"
                  value={editingDriver?.visite_medicale || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, visite_medicale: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-visite_sistel">Prochaine visite SISTEL</Label>
                <Input
                  id="edit-visite_sistel"
                  type="date"
                  lang="fr"
                  value={editingDriver?.visite_sistel || ""}
                  onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, visite_sistel: e.target.value } : null)}
                  className="shadow-3d-strong"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 h-10">
                  <input
                    type="checkbox"
                    id="edit-isTaxi"
                    checked={editingDriver?.isTaxi || false}
                    onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, isTaxi: e.target.checked } : null)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="edit-isTaxi">Chauffeur de taxi</Label>
                </div>
              </div>
            </div>

            {editingDriver?.isTaxi && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-fco_date">Date de validité FCO</Label>
                    <Input
                      id="edit-fco_date"
                      type="date"
                      lang="fr"
                      value={editingDriver?.fco_date || ""}
                      onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, fco_date: e.target.value } : null)}
                      className="shadow-3d-strong"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-carte_pro_numero">Numéro carte pro</Label>
                    <Input
                      id="edit-carte_pro_numero"
                      placeholder="T-75-2024-12345"
                      value={editingDriver?.carte_pro_numero || ""}
                      onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, carte_pro_numero: e.target.value } : null)}
                      className="shadow-3d-strong"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-carte_pro_validite">Date de validité carte pro</Label>
                  <Input
                    id="edit-carte_pro_validite"
                    type="date"
                    lang="fr"
                    value={editingDriver?.carte_pro_validite || ""}
                    onChange={(e) => setEditingDriver(editingDriver ? { ...editingDriver, carte_pro_validite: e.target.value } : null)}
                    className="shadow-3d-strong"
                  />
                </div>
              </>
            )}

            <CustomFieldsEditor
              fields={customFields}
              onChange={setCustomFields}
              userRole={userRole}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowEditDriver(false);
              setEditingDriver(null);
              setCustomFields([]);
            }}>
              Annuler
            </Button>
            <Button
              onClick={handleUpdateDriver}
              disabled={
                !editingDriver ||
                !editingDriver.nom?.trim() ||
                !editingDriver.prenom?.trim()
                // CORRECTION: Email n'est plus obligatoire (peut être null ou vide)
              }
            >
              <Edit className="mr-2 h-4 w-4" />
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Driver Details Dialog */}
      <AnimatePresence>
        {selectedDriver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedDriver(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[90vh]"
            >
              <Card3D intensity="high">
                <Card className="shadow-3d-strong glass-morphism border-2 overflow-hidden flex flex-col max-h-[90vh]">
                  {/* Header */}
                  <div className="p-6 bg-gradient-to-br from-green-500 to-green-600 text-white flex-shrink-0">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                          <User className="h-6 w-6" />
                        </div>
                        <div>
                          <h2 className="text-2xl mb-1">{formatTitleCase(selectedDriver.prenom)} {formatNomFamille(selectedDriver.nom)}</h2>
                          <p className="text-white/90">
                            Depuis le {selectedDriver.dateEntree ? formatDateFr(selectedDriver.dateEntree) : "N/A"}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedDriver(null)}
                        className="text-white hover:bg-white/20"
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>

                  {/* Content with Scroll */}
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <ScrollArea className="h-full">
                      <div className="p-6 space-y-6">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={getStatusColor(selectedDriver.statut)}>
                          {selectedDriver.statut}
                        </Badge>
                        {selectedDriver.isTaxi && (
                          <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                            🚕 Chauffeur de taxi
                          </Badge>
                        )}
                      </div>

                    {/* Informations générales */}
                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <User className="h-5 w-5" />
                        Informations personnelles
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Téléphone</span>
                          </div>
                          <p className="font-medium">{selectedDriver.tel || "Non renseigné"}</p>
                        </Card>
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Email</span>
                          </div>
                          <p className="font-medium truncate">{selectedDriver.email || "Non renseigné"}</p>
                        </Card>
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Date de naissance</span>
                          </div>
                          <p className="font-medium">
                            {selectedDriver.date_naissance ? formatDateFr(selectedDriver.date_naissance) : "Non renseignée"}
                          </p>
                        </Card>
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Lieu de naissance</span>
                          </div>
                          <p className="font-medium">{selectedDriver.lieu_naissance || "Non renseigné"}</p>
                        </Card>
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Véhicule</span>
                          </div>
                          <p className="font-medium">{selectedDriver.vehicule || "Non assigné"}</p>
                        </Card>
                        <Card className="p-4 bg-secondary/50">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">Date d'entrée</span>
                          </div>
                          <p className="font-medium">
                            {selectedDriver.dateEntree ? formatDateFr(selectedDriver.dateEntree) : "Non renseignée"}
                          </p>
                        </Card>
                      </div>
                    </div>

                    {/* Visites médicales et techniques */}
                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <Stethoscope className="h-5 w-5" />
                        Visites obligatoires
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <Card className="p-4 bg-blue-500/10 border-blue-500/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Stethoscope className="h-4 w-4 text-blue-600" />
                            <span className="text-xs text-muted-foreground">Visite médicale</span>
                          </div>
                          <p className="font-medium">
                            {selectedDriver.visite_medicale
                              ? formatDateFr(selectedDriver.visite_medicale)
                              : "Non renseignée"}
                          </p>
                        </Card>
                        <Card className="p-4 bg-purple-500/10 border-purple-500/20">
                          <div className="flex items-center gap-2 mb-2">
                            <Shield className="h-4 w-4 text-purple-600" />
                            <span className="text-xs text-muted-foreground">Visite SISTEL</span>
                          </div>
                          <p className="font-medium">
                            {selectedDriver.visite_sistel
                              ? formatDateFr(selectedDriver.visite_sistel)
                              : "Non renseignée"}
                          </p>
                        </Card>
                      </div>
                    </div>

                    {/* Informations taxi */}
                    {selectedDriver.isTaxi && (
                      <div>
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <CreditCard className="h-5 w-5" />
                          Informations taxi
                        </h3>
                        <div className="space-y-3">
                          <Card className="p-4 bg-yellow-500/10 border-yellow-500/20">
                            <div className="flex items-center gap-2 mb-2">
                              <GraduationCap className="h-4 w-4 text-yellow-600" />
                              <span className="text-xs text-muted-foreground">FCO (Formation Continue)</span>
                            </div>
                            <p className="font-medium">
                              {/* CORRECTION: Afficher d'abord depuis technical_json, puis depuis fco_date */}
                              {(() => {
                                const fcoDate = (selectedDriver as any)?.technical_json?.["FCO - Date de validité"] 
                                  || selectedDriver.fco_date;
                                return fcoDate
                                  ? `Valide jusqu'au ${formatDateFr(String(fcoDate))}`
                                  : "Non renseignée";
                              })()}
                            </p>
                          </Card>
                          <Card className="p-4 bg-green-500/10 border-green-500/20">
                            <div className="flex items-center gap-2 mb-2">
                              <CreditCard className="h-4 w-4 text-green-600" />
                              <span className="text-xs text-muted-foreground">Carte professionnelle</span>
                            </div>
                            <p className="font-medium mb-1">
                              {/* CORRECTION: Afficher d'abord depuis technical_json, puis depuis carte_pro_numero */}
                              {(() => {
                                const carteProNumero = (selectedDriver as any)?.technical_json?.["Numéros Carte PRO"]
                                  || selectedDriver.carte_pro_numero;
                                return carteProNumero || "Non renseignée";
                              })()}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {selectedDriver.carte_pro_validite
                                ? `Valide jusqu'au ${formatDateFr(selectedDriver.carte_pro_validite)}`
                                : (selectedDriver.carte_pro_validite === null || selectedDriver.carte_pro_validite === undefined 
                                  ? "Date de validité non renseignée" 
                                  : "")}
                            </p>
                          </Card>
                        </div>
                      </div>
                    )}

                    {/* Données techniques (technical_json) */}
                    {(selectedDriver as any)?.technical_json && Object.keys((selectedDriver as any).technical_json).length > 0 && (
                      <div className="border-t pt-4">
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          Données techniques
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          {Object.entries((selectedDriver as any).technical_json).map(([key, value]) => (
                            <Card key={key} className="p-4 bg-purple-500/10 border-purple-500/20">
                              <p className="text-xs text-muted-foreground mb-1">{key}</p>
                              <p className="font-medium">
                                {value ? (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/) 
                                  ? formatDateFr(value)
                                  : String(value)) 
                                  : "Non renseigné"}
                              </p>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Champs personnalisés */}
                    {selectedDriver.custom_fields && selectedDriver.custom_fields.length > 0 && (
                      <div className="border-t pt-4">
                        <h3 className="font-medium mb-3">📝 Champs personnalisés</h3>
                        <div className="grid grid-cols-2 gap-4">
                          {selectedDriver.custom_fields.map((field) => (
                            <Card key={field.id} className="p-4 bg-secondary/50">
                              <p className="text-xs text-muted-foreground mb-1">{field.label}</p>
                              <p className="font-mono text-sm">{field.value}</p>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                      <div className="flex gap-2 pt-4 border-t">
                        <Button
                          className="flex-1 shadow-3d-strong hover:glow-effect-strong"
                          onClick={() => handleEditClick(selectedDriver)}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Modifier
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 shadow-3d-strong text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => {
                            handleDeleteDriver(selectedDriver.id);
                            setSelectedDriver(null);
                          }}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Supprimer
                        </Button>
                      </div>
                      </div>
                    </ScrollArea>
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}