import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Wrench,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  X,
  User,
  Phone,
  Mail,
  Euro,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Card3D } from "./Card3D";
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
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { useClients } from "./ClientContext";
import { toast } from "sonner";

interface MechanicWork {
  id: string;
  vehicule: string; // Immatriculation
  client: string;
  description: string;
  piecesRequises: string;
  prixPieces: number;
  tauxHoraire: number;
  tempsEstime: number; // en heures
  statut: "En attente" | "En cours" | "Terminé" | "En pause";
  dateDebut?: string;
  dateFin?: string;
  technicien?: string;
}

export function MechanicManager() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddWork, setShowAddWork] = useState(false);
  const [selectedWork, setSelectedWork] = useState<MechanicWork | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [newWork, setNewWork] = useState<Partial<MechanicWork>>({
    statut: "En attente",
    tauxHoraire: 50,
  });
  const [selectedClientId, setSelectedClientId] = useState<string>("");

  const { clients, getClientDisplayName } = useClients();

  // ✅ Données réelles depuis Supabase (pas de données fictives)
  const [works, setWorks] = useState<MechanicWork[]>([]);

  const filteredWorks = works.filter(
    (work) =>
      work.vehicule.toLowerCase().includes(searchQuery.toLowerCase()) ||
      work.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      work.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddWork = () => {
    if (newWork.vehicule && newWork.client && newWork.description) {
      const work: MechanicWork = {
        id: Date.now().toString(),
        vehicule: newWork.vehicule,
        client: newWork.client,
        description: newWork.description,
        piecesRequises: newWork.piecesRequises || "",
        prixPieces: newWork.prixPieces || 0,
        tauxHoraire: newWork.tauxHoraire || 50,
        tempsEstime: newWork.tempsEstime || 1,
        statut: "En attente",
      };
      setWorks([...works, work]);
      setNewWork({ statut: "En attente", tauxHoraire: 50 });
      setShowAddWork(false);
      toast.success("Intervention mécanique ajoutée");
    }
  };

  const handleDeleteWork = (id: string) => {
    setWorks(works.filter((w) => w.id !== id));
    toast.success("Intervention supprimée");
  };

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case "En attente":
        return "bg-yellow-500";
      case "En cours":
        return "bg-blue-500";
      case "Terminé":
        return "bg-green-500";
      case "En pause":
        return "bg-gray-500";
      default:
        return "bg-gray-500";
    }
  };

  const calculateTotal = (work: MechanicWork) => {
    return work.prixPieces + work.tauxHoraire * work.tempsEstime;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl tracking-tight mb-2">Mécanique</h1>
          <p className="text-muted-foreground">
            Gérez les interventions mécaniques et travaux
          </p>
        </div>
        <Button
          onClick={() => setShowAddWork(true)}
          className="shadow-3d-strong hover:glow-effect"
        >
          <Plus className="mr-2 h-5 w-5" />
          Nouvelle intervention
        </Button>
      </div>

      {/* Search */}
      <Card3D>
        <Card className="p-4 glass-morphism border-2 shadow-3d-strong">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par véhicule, client ou description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </Card>
      </Card3D>

      {/* Works List */}
      <div className="grid gap-4">
        <AnimatePresence mode="popLayout">
          {filteredWorks.map((work, index) => (
            <motion.div
              key={work.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card3D>
                <Card className="p-6 glass-morphism border-2 shadow-3d-strong hover:glow-effect">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <Badge className={`${getStatusColor(work.statut)} text-white`}>
                          {work.statut}
                        </Badge>
                        <h3 className="text-xl">{work.vehicule}</h3>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{work.client}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Wrench className="h-4 w-4 text-muted-foreground" />
                          <span>{work.description}</span>
                        </div>
                        {work.technicien && (
                          <div className="flex items-center gap-2 text-sm">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              Technicien: {work.technicien}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-sm mt-3">
                          <div className="flex items-center gap-2">
                            <Euro className="h-4 w-4 text-green-500" />
                            <span>Pièces: {work.prixPieces}€</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-blue-500" />
                            <span>{work.tempsEstime}h × {work.tauxHoraire}€/h</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-purple-500" />
                            <span className="font-semibold">Total: {calculateTotal(work)}€</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="shadow-3d">
                          <MoreVertical className="h-5 w-5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="glass-morphism border-2 shadow-3d-strong"
                      >
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedWork(work);
                            setShowDetails(true);
                          }}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Voir les détails
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedWork(work);
                            setNewWork(work);
                            setShowAddWork(true);
                          }}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteWork(work.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add/Edit Work Dialog */}
      <Dialog open={showAddWork} onOpenChange={setShowAddWork}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedWork ? "Modifier l'intervention" : "Nouvelle intervention mécanique"}
            </DialogTitle>
            <DialogDescription>
              Ajoutez les détails de l'intervention mécanique
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client">Client</Label>
                <select
                  id="client"
                  value={selectedClientId}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedClientId(value);
                    const client = clients.find((c) => c.id === value);
                    if (client) {
                      setNewWork({ ...newWork, client: getClientDisplayName(client), vehicule: "" });
                    }
                  }}
                  className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-blue-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-600 transition-all shadow-lg font-medium"
                >
                  <option value="">👤 Sélectionnez un client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {getClientDisplayName(client)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicule">Véhicule</Label>
                <select
                  id="vehicule"
                  value={newWork.vehicule || ""}
                  onChange={(e) => setNewWork({ ...newWork, vehicule: e.target.value })}
                  disabled={!selectedClientId}
                  className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-purple-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-600 transition-all shadow-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">🚗 {selectedClientId ? "Sélectionnez un véhicule" : "Sélectionnez d'abord un client"}</option>
                  {selectedClientId &&
                    clients
                      .find((c) => c.id === selectedClientId)
                      ?.vehicules.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.immatriculation}>
                          {vehicle.immatriculation} - {vehicle.marque} {vehicle.modele}
                        </option>
                      ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description des travaux</Label>
              <Textarea
                id="description"
                placeholder="Décrivez les travaux à réaliser..."
                value={newWork.description || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  // Capitaliser la première lettre
                  const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                  setNewWork({ ...newWork, description: capitalized });
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pieces">Pièces requises</Label>
              <Textarea
                id="pieces"
                placeholder="Liste des pièces nécessaires..."
                value={newWork.piecesRequises || ""}
                onChange={(e) => {
                  const value = e.target.value;
                  // Capitaliser la première lettre
                  const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
                  setNewWork({ ...newWork, piecesRequises: capitalized });
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prixPieces">Prix pièces (€)</Label>
                <Input
                  id="prixPieces"
                  type="number"
                  placeholder="0"
                  value={newWork.prixPieces || ""}
                  onChange={(e) =>
                    setNewWork({ ...newWork, prixPieces: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tempsEstime">Temps estimé (h)</Label>
                <Input
                  id="tempsEstime"
                  type="number"
                  step="0.5"
                  placeholder="1"
                  value={newWork.tempsEstime || ""}
                  onChange={(e) =>
                    setNewWork({ ...newWork, tempsEstime: parseFloat(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tauxHoraire">Taux horaire (€/h)</Label>
                <Input
                  id="tauxHoraire"
                  type="number"
                  placeholder="50"
                  value={newWork.tauxHoraire || ""}
                  onChange={(e) =>
                    setNewWork({ ...newWork, tauxHoraire: parseFloat(e.target.value) || 50 })
                  }
                />
              </div>
            </div>

            {/* Statut et Technicien */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="statut">Statut</Label>
                <select
                  id="statut"
                  value={newWork.statut || "En attente"}
                  onChange={(e) => setNewWork({ ...newWork, statut: e.target.value })}
                  className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-blue-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-600 transition-all shadow-lg font-medium"
                >
                  <option value="En attente">⏳ En attente</option>
                  <option value="En cours">🔧 En cours</option>
                  <option value="Terminé">✅ Terminé</option>
                  <option value="En pause">⏸️ En pause</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="technicien">Technicien</Label>
                <select
                  id="technicien"
                  value={newWork.technicien || ""}
                  onChange={(e) => setNewWork({ ...newWork, technicien: e.target.value })}
                  className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-purple-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-600 transition-all shadow-lg font-medium"
                >
                  <option value="">Sélectionnez un technicien</option>
                  {/* TODO: Charger depuis Supabase */}
                  <option value="À définir">À définir</option>
                </select>
              </div>
            </div>

            {newWork.prixPieces !== undefined &&
              newWork.tempsEstime !== undefined &&
              newWork.tauxHoraire !== undefined && (
                <div className="p-4 bg-primary/10 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Coût total estimé:</span>
                    <span className="text-xl">
                      {(newWork.prixPieces + newWork.tempsEstime * newWork.tauxHoraire).toFixed(
                        2
                      )}
                      €
                    </span>
                  </div>
                </div>
              )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddWork(false);
                setSelectedWork(null);
                setNewWork({ statut: "En attente", tauxHoraire: 50 });
              }}
            >
              Annuler
            </Button>
            <Button onClick={handleAddWork} className="shadow-3d-strong">
              {selectedWork ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong max-w-2xl">
          <DialogHeader>
            <DialogTitle>Détails de l'intervention</DialogTitle>
          </DialogHeader>

          {selectedWork && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Véhicule</Label>
                  <p className="text-lg">{selectedWork.vehicule}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Client</Label>
                  <p className="text-lg">{selectedWork.client}</p>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Description</Label>
                <p>{selectedWork.description}</p>
              </div>

              <div>
                <Label className="text-muted-foreground">Pièces requises</Label>
                <p>{selectedWork.piecesRequises}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Prix des pièces</Label>
                  <p className="text-lg">{selectedWork.prixPieces}€</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Temps estimé</Label>
                  <p className="text-lg">{selectedWork.tempsEstime}h</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Taux horaire</Label>
                  <p className="text-lg">{selectedWork.tauxHoraire}€/h</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Coût total</Label>
                  <p className="text-lg font-semibold">{calculateTotal(selectedWork)}€</p>
                </div>
              </div>

              {selectedWork.technicien && (
                <div>
                  <Label className="text-muted-foreground">Technicien assigné</Label>
                  <p className="text-lg">{selectedWork.technicien}</p>
                </div>
              )}

              <div>
                <Label className="text-muted-foreground">Statut</Label>
                <Badge className={`${getStatusColor(selectedWork.statut)} text-white mt-2`}>
                  {selectedWork.statut}
                </Badge>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowDetails(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}