import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Phone,
  Mail,
  Calendar,
  Wrench,
  Eye,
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
import { supabase } from "../utils/supabase/client";
import { toast } from "sonner";
import { formatDateFr } from "@/utils/formatters";

interface Technicien {
  id: string;
  nom: string;
  prenom: string;
  specialite: "mecanique" | "carrosserie" | "les deux";
  telephone?: string;
  email?: string;
  date_embauche?: string;
  is_actif: boolean;
}

export function TechniciensManager() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedTechnicien, setSelectedTechnicien] = useState<Technicien | null>(null);
  const [techniciens, setTechniciens] = useState<Technicien[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Technicien>>({
    nom: "",
    prenom: "",
    specialite: "mecanique",
    telephone: "",
    email: "",
    date_embauche: "",
    is_actif: true,
  });

  // Charger les techniciens
  useEffect(() => {
    fetchTechniciens();
  }, []);

  const fetchTechniciens = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("techniciens")
        .select("*")
        .order("nom");

      if (error) throw error;
      setTechniciens(data || []);
    } catch (error: any) {
      toast.error("Erreur lors du chargement des techniciens");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const filteredTechniciens = techniciens.filter(
    (tech) =>
      tech.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tech.prenom.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tech.specialite.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddTechnicien = async () => {
    if (!formData.nom || !formData.prenom) {
      toast.error("Nom et prénom sont requis");
      return;
    }

    try {
      const { error } = await supabase.from("techniciens").insert([formData]);

      if (error) throw error;

      toast.success("Technicien ajouté avec succès");
      setShowAddDialog(false);
      setFormData({
        nom: "",
        prenom: "",
        specialite: "mecanique",
        telephone: "",
        email: "",
        date_embauche: "",
        is_actif: true,
      });
      fetchTechniciens();
    } catch (error: any) {
      toast.error("Erreur lors de l'ajout du technicien");
      console.error(error);
    }
  };

  const handleUpdateTechnicien = async () => {
    if (!selectedTechnicien) return;

    try {
      const { error } = await supabase
        .from("techniciens")
        .update(formData)
        .eq("id", selectedTechnicien.id);

      if (error) throw error;

      toast.success("Technicien modifié avec succès");
      setShowAddDialog(false);
      setSelectedTechnicien(null);
      fetchTechniciens();
    } catch (error: any) {
      toast.error("Erreur lors de la modification");
      console.error(error);
    }
  };

  const handleDeleteTechnicien = async (id: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce technicien ?")) return;

    try {
      const { error } = await supabase.from("techniciens").delete().eq("id", id);

      if (error) throw error;

      toast.success("Technicien supprimé");
      fetchTechniciens();
    } catch (error: any) {
      toast.error("Erreur lors de la suppression");
      console.error(error);
    }
  };

  const getSpecialiteColor = (specialite: string) => {
    switch (specialite) {
      case "mecanique":
        return "bg-blue-500";
      case "carrosserie":
        return "bg-purple-500";
      case "les deux":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  const getSpecialiteIcon = (specialite: string) => {
    return <Wrench className="h-4 w-4" />;
  };

  const stats = [
    {
      label: "Total Techniciens",
      value: techniciens.length.toString(),
      color: "from-blue-500 to-blue-600",
    },
    {
      label: "Actifs",
      value: techniciens.filter((t) => t.is_actif).length.toString(),
      color: "from-green-500 to-green-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl tracking-tight mb-2">👨‍🔧 Techniciens</h1>
          <p className="text-muted-foreground">
            Gérez vos techniciens mécanique et carrosserie
          </p>
        </div>
        <Button
          onClick={() => {
            setSelectedTechnicien(null);
            setFormData({
              nom: "",
              prenom: "",
              specialite: "mecanique",
              telephone: "",
              email: "",
              date_embauche: "",
              is_actif: true,
            });
            setShowAddDialog(true);
          }}
          className="shadow-3d-strong hover:glow-effect"
        >
          <Plus className="mr-2 h-5 w-5" />
          Nouveau technicien
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D>
              <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
                <p className="text-sm text-muted-foreground mb-2">{stat.label}</p>
                <p className="text-3xl tracking-tight">{stat.value}</p>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Search */}
      <Card3D>
        <Card className="p-4 glass-morphism border-2 shadow-3d-strong">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par nom, prénom, spécialité..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>
      </Card3D>

      {/* Liste des techniciens */}
      <div className="grid gap-4">
        <AnimatePresence mode="popLayout">
          {filteredTechniciens.map((tech, index) => (
            <motion.div
              key={tech.id}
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
                        <div
                          className={`p-2 rounded-lg ${getSpecialiteColor(
                            tech.specialite
                          )}`}
                        >
                          {getSpecialiteIcon(tech.specialite)}
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold">
                            {tech.prenom} {tech.nom}
                          </h3>
                          <Badge variant="outline" className="mt-1">
                            {tech.specialite === "mecanique"
                              ? "🔧 Mécanique"
                              : tech.specialite === "carrosserie"
                              ? "🎨 Carrosserie"
                              : "🔧🎨 Les deux"}
                          </Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground">
                        {tech.telephone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            {tech.telephone}
                          </div>
                        )}
                        {tech.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            {tech.email}
                          </div>
                        )}
                        {tech.date_embauche && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Embauché le{" "}
                            {formatDateFr(tech.date_embauche)}
                          </div>
                        )}
                        <div>
                          <Badge
                            variant={tech.is_actif ? "default" : "secondary"}
                            className={
                              tech.is_actif ? "bg-green-500" : "bg-gray-500"
                            }
                          >
                            {tech.is_actif ? "✅ Actif" : "❌ Inactif"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="glass-morphism border-2 shadow-3d-strong"
                      >
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedTechnicien(tech);
                            setShowDetailsDialog(true);
                          }}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Voir les détails
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedTechnicien(tech);
                            setFormData(tech);
                            setShowAddDialog(true);
                          }}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteTechnicien(tech.id)}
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

        {filteredTechniciens.length === 0 && !loading && (
          <Card className="p-12 text-center glass-morphism border-2">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Aucun technicien trouvé</p>
          </Card>
        )}
      </div>

      {/* Dialog Ajout/Modification */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedTechnicien ? "Modifier le technicien" : "Nouveau technicien"}
            </DialogTitle>
            <DialogDescription>
              Renseignez les informations du technicien
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nom">Nom *</Label>
                <Input
                  id="nom"
                  placeholder="DUPONT"
                  value={formData.nom || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, nom: e.target.value.toUpperCase() })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prenom">Prénom *</Label>
                <Input
                  id="prenom"
                  placeholder="Jean"
                  value={formData.prenom || ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    const capitalized =
                      value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
                    setFormData({ ...formData, prenom: capitalized });
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="specialite">Spécialité *</Label>
              <select
                id="specialite"
                value={formData.specialite}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    specialite: e.target.value as any,
                  })
                }
                className="w-full h-12 px-4 py-2 text-base rounded-lg border-2 border-purple-400 bg-gradient-to-r from-slate-800 to-slate-900 text-white hover:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-600 transition-all shadow-lg font-medium"
              >
                <option value="mecanique">🔧 Mécanique</option>
                <option value="carrosserie">🎨 Carrosserie</option>
                <option value="les deux">🔧🎨 Les deux</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="telephone">Téléphone</Label>
                <Input
                  id="telephone"
                  placeholder="06 12 34 56 78"
                  value={formData.telephone || ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    const formatted = digits.match(/.{1,2}/g)?.join(" ") || digits;
                    setFormData({ ...formData, telephone: formatted });
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="jean.dupont@exemple.fr"
                  value={formData.email || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date_embauche">Date d'embauche</Label>
              <Input
                id="date_embauche"
                type="date"
                value={formData.date_embauche || ""}
                onChange={(e) =>
                  setFormData({ ...formData, date_embauche: e.target.value })
                }
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_actif"
                checked={formData.is_actif}
                onChange={(e) =>
                  setFormData({ ...formData, is_actif: e.target.checked })
                }
                className="h-4 w-4"
              />
              <Label htmlFor="is_actif">Technicien actif</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              Annuler
            </Button>
            <Button
              onClick={
                selectedTechnicien ? handleUpdateTechnicien : handleAddTechnicien
              }
              className="shadow-3d-strong"
            >
              {selectedTechnicien ? "Modifier" : "Ajouter"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Détails */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="glass-morphism border-2 shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Détails du technicien</DialogTitle>
          </DialogHeader>
          {selectedTechnicien && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Nom complet</p>
                <p className="text-lg font-semibold">
                  {selectedTechnicien.prenom} {selectedTechnicien.nom}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Spécialité</p>
                <Badge variant="outline">
                  {selectedTechnicien.specialite === "mecanique"
                    ? "🔧 Mécanique"
                    : selectedTechnicien.specialite === "carrosserie"
                    ? "🎨 Carrosserie"
                    : "🔧🎨 Les deux"}
                </Badge>
              </div>
              {selectedTechnicien.telephone && (
                <div>
                  <p className="text-sm text-muted-foreground">Téléphone</p>
                  <p>{selectedTechnicien.telephone}</p>
                </div>
              )}
              {selectedTechnicien.email && (
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p>{selectedTechnicien.email}</p>
                </div>
              )}
              {selectedTechnicien.date_embauche && (
                <div>
                  <p className="text-sm text-muted-foreground">Date d'embauche</p>
                  <p>
                    {formatDateFr(selectedTechnicien.date_embauche)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Statut</p>
                <Badge
                  variant={selectedTechnicien.is_actif ? "default" : "secondary"}
                  className={
                    selectedTechnicien.is_actif ? "bg-green-500" : "bg-gray-500"
                  }
                >
                  {selectedTechnicien.is_actif ? "✅ Actif" : "❌ Inactif"}
                </Badge>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
