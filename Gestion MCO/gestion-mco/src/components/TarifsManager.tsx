import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { toast } from "sonner";
import { DollarSign, Plus, Edit2, Trash2, Save, X, Wrench, Palette, Settings, Clock } from "lucide-react";

interface Prestation {
  id: string;
  nom: string;
  description: string | null;
  categorie: string;
  prix_ht: number;
  prix_ttc: number;
  tva_taux: number;
  duree_estimee: number;
  unite: string;
  actif: boolean;
  created_at: string;
}

interface TarifsManagerProps {
  organizationId: string;
  userRole: string;
}

export function TarifsManager({ organizationId, userRole }: TarifsManagerProps) {
  const [prestations, setPrestations] = useState<Prestation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingPrestation, setEditingPrestation] = useState<Prestation | null>(null);
  
  // Formulaire
  const [formData, setFormData] = useState({
    nom: "",
    description: "",
    categorie: "mecanique",
    prix_ht: "",
    tva_taux: "20",
    duree_estimee: "1",
    unite: "forfait",
    actif: true,
  });

  // Charger les prestations
  useEffect(() => {
    loadPrestations();
  }, [organizationId]);

  const loadPrestations = async () => {
    try {
      const { data, error } = await supabase
        .from("prestations")
        .select("*")
        .eq("organization_id", organizationId)
        .order("categorie", { ascending: true })
        .order("nom", { ascending: true });

      if (error) throw error;
      setPrestations(data || []);
    } catch (error) {
      console.error("Erreur chargement prestations:", error);
      toast.error("Impossible de charger les prestations");
    } finally {
      setLoading(false);
    }
  };

  // Calcul auto du TTC
  const calculateTTC = (ht: number, tva: number) => {
    return (ht * (1 + tva / 100)).toFixed(2);
  };

  // Ajouter/Modifier prestation
  const handleSave = async () => {
    try {
      const prix_ht = parseFloat(formData.prix_ht);
      const tva_taux = parseFloat(formData.tva_taux);
      const prix_ttc = parseFloat(calculateTTC(prix_ht, tva_taux));

      const prestationData = {
        organization_id: organizationId,
        nom: formData.nom,
        description: formData.description || null,
        categorie: formData.categorie,
        prix_ht,
        prix_ttc,
        tva_taux,
        duree_estimee: parseFloat(formData.duree_estimee),
        unite: formData.unite,
        actif: formData.actif,
      };

      if (editingPrestation) {
        // Modification
        const { error } = await supabase
          .from("prestations")
          .update(prestationData)
          .eq("id", editingPrestation.id);

        if (error) throw error;
        toast.success("Prestation modifiée !");
      } else {
        // Création
        const { error } = await supabase
          .from("prestations")
          .insert(prestationData);

        if (error) throw error;
        toast.success("Prestation créée !");
      }

      loadPrestations();
      resetForm();
      setShowDialog(false);
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  // Supprimer prestation
  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette prestation ?")) return;

    try {
      const { error } = await supabase
        .from("prestations")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Prestation supprimée");
      loadPrestations();
    } catch (error) {
      console.error("Erreur suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  // Éditer prestation
  const handleEdit = (prestation: Prestation) => {
    setEditingPrestation(prestation);
    setFormData({
      nom: prestation.nom,
      description: prestation.description || "",
      categorie: prestation.categorie,
      prix_ht: prestation.prix_ht.toString(),
      tva_taux: prestation.tva_taux.toString(),
      duree_estimee: prestation.duree_estimee.toString(),
      unite: prestation.unite,
      actif: prestation.actif,
    });
    setShowDialog(true);
  };

  // Reset formulaire
  const resetForm = () => {
    setFormData({
      nom: "",
      description: "",
      categorie: "mecanique",
      prix_ht: "",
      tva_taux: "20",
      duree_estimee: "1",
      unite: "forfait",
      actif: true,
    });
    setEditingPrestation(null);
  };

  // Icône par catégorie
  const getCategoryIcon = (categorie: string) => {
    switch (categorie) {
      case "mecanique": return <Wrench className="h-4 w-4" />;
      case "carrosserie": return <Palette className="h-4 w-4" />;
      case "entretien": return <Settings className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  // Couleur par catégorie (cyber)
  const getCategoryColor = (categorie: string) => {
    switch (categorie) {
      case "mecanique": return "from-purple-500 to-purple-600";
      case "carrosserie": return "from-blue-500 to-blue-600";
      case "entretien": return "from-cyan-500 to-cyan-600";
      default: return "from-violet-500 to-violet-600";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <DollarSign className="h-12 w-12 text-purple-400" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Glassmorphism */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Paramètres Tarifs
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Gérez vos prestations et vos prix
          </p>
        </div>

        {(userRole === "admin" || userRole === "manager") && (
          <Button
            onClick={() => {
              resetForm();
              setShowDialog(true);
            }}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/50"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle Prestation
          </Button>
        )}
      </motion.div>

      {/* Statistiques Glassmorphism */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {["mecanique", "carrosserie", "entretien"].map((cat) => {
          const count = prestations.filter(p => p.categorie === cat && p.actif).length;
          const total = prestations
            .filter(p => p.categorie === cat && p.actif)
            .reduce((sum, p) => sum + p.prix_ht, 0);

          return (
            <motion.div
              key={cat}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative group"
            >
              <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-lg hover:shadow-purple-500/20 transition-all">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${getCategoryColor(cat)}`}>
                      {getCategoryIcon(cat)}
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-white">{count}</p>
                      <p className="text-xs text-muted-foreground capitalize">{cat}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-xs text-muted-foreground">Total catalogue</p>
                    <p className="text-lg font-semibold text-purple-400">{total.toFixed(2)}€ HT</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative group"
        >
          <Card className="backdrop-blur-xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-400/30 shadow-lg hover:shadow-blue-500/20 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600">
                  <DollarSign className="h-4 w-4 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{prestations.filter(p => p.actif).length}</p>
                  <p className="text-xs text-muted-foreground">Total actifs</p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-xs text-muted-foreground">Catalogue total</p>
                <p className="text-lg font-semibold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                  {prestations.reduce((sum, p) => sum + (p.actif ? p.prix_ht : 0), 0).toFixed(2)}€ HT
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Table Glassmorphism */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white">Liste des Prestations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-white/10 hover:bg-white/5">
                    <TableHead className="text-purple-300 font-semibold">Service</TableHead>
                    <TableHead className="text-purple-300 font-semibold">Catégorie</TableHead>
                    <TableHead className="text-purple-300 font-semibold text-right">Prix HT</TableHead>
                    <TableHead className="text-purple-300 font-semibold text-right">Prix TTC</TableHead>
                    <TableHead className="text-purple-300 font-semibold text-center">Durée</TableHead>
                    <TableHead className="text-purple-300 font-semibold text-center">Statut</TableHead>
                    {(userRole === "admin" || userRole === "manager") && (
                      <TableHead className="text-purple-300 font-semibold text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {prestations.map((prestation, index) => (
                      <motion.tr
                        key={prestation.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors"
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium text-white">{prestation.nom}</p>
                            {prestation.description && (
                              <p className="text-xs text-muted-foreground mt-1">{prestation.description}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={`bg-gradient-to-r ${getCategoryColor(prestation.categorie)} border-0 text-white`}>
                            <span className="flex items-center gap-1">
                              {getCategoryIcon(prestation.categorie)}
                              <span className="capitalize">{prestation.categorie}</span>
                            </span>
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="font-semibold text-purple-400">{prestation.prix_ht.toFixed(2)}€</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="font-semibold text-blue-400">{prestation.prix_ttc.toFixed(2)}€</span>
                          <span className="text-xs text-muted-foreground ml-1">({prestation.tva_taux}%)</span>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1 text-cyan-400">
                            <Clock className="h-3 w-3" />
                            <span className="text-sm">{prestation.duree_estimee}h</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {prestation.actif ? (
                            <Badge className="bg-gradient-to-r from-green-500 to-green-600 border-0 text-white shadow-lg shadow-green-500/30">
                              Actif
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-gray-500 text-gray-400">
                              Inactif
                            </Badge>
                          )}
                        </TableCell>
                        {(userRole === "admin" || userRole === "manager") && (
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(prestation)}
                                className="hover:bg-blue-500/20 hover:text-blue-400"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(prestation.id)}
                                className="hover:bg-red-500/20 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>

              {prestations.length === 0 && (
                <div className="text-center py-12">
                  <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">Aucune prestation configurée</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Dialog Glassmorphism */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="backdrop-blur-xl bg-slate-900/90 border-purple-400/30 text-white shadow-2xl shadow-purple-500/20">
          <DialogHeader>
            <DialogTitle className="text-2xl bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              {editingPrestation ? "Modifier" : "Nouvelle"} Prestation
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {editingPrestation ? "Modifiez" : "Créez"} une prestation pour votre catalogue
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Nom du service *</Label>
                <Input
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  placeholder="Ex: Révision complète"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-purple-300">Catégorie *</Label>
                <select
                  value={formData.categorie}
                  onChange={(e) => setFormData({ ...formData, categorie: e.target.value })}
                  className="w-full h-10 px-3 rounded-md bg-white/5 border border-purple-400/30 text-white"
                >
                  <option value="mecanique">Mécanique</option>
                  <option value="carrosserie">Carrosserie</option>
                  <option value="entretien">Entretien</option>
                  <option value="reparation">Réparation</option>
                  <option value="diagnostic">Diagnostic</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-purple-300">Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Description détaillée du service..."
                className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500 min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Prix HT *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.prix_ht}
                  onChange={(e) => setFormData({ ...formData, prix_ht: e.target.value })}
                  placeholder="0.00"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-purple-300">TVA %</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.tva_taux}
                  onChange={(e) => setFormData({ ...formData, tva_taux: e.target.value })}
                  className="bg-white/5 border-purple-400/30 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-purple-300">Prix TTC</Label>
                <Input
                  value={formData.prix_ht ? calculateTTC(parseFloat(formData.prix_ht), parseFloat(formData.tva_taux)) : "0.00"}
                  disabled
                  className="bg-blue-500/10 border-blue-400/30 text-blue-400 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Durée estimée (h)</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={formData.duree_estimee}
                  onChange={(e) => setFormData({ ...formData, duree_estimee: e.target.value })}
                  className="bg-white/5 border-purple-400/30 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-purple-300">Unité</Label>
                <select
                  value={formData.unite}
                  onChange={(e) => setFormData({ ...formData, unite: e.target.value })}
                  className="w-full h-10 px-3 rounded-md bg-white/5 border border-purple-400/30 text-white"
                >
                  <option value="forfait">Forfait</option>
                  <option value="heure">Heure</option>
                  <option value="kilometre">Kilomètre</option>
                  <option value="piece">Pièce</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.actif}
                onChange={(e) => setFormData({ ...formData, actif: e.target.checked })}
                className="w-4 h-4 rounded border-purple-400/30 bg-white/5 text-purple-600"
              />
              <Label className="text-purple-300">Prestation active</Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDialog(false);
                resetForm();
              }}
              className="border-white/10 text-white hover:bg-white/5"
            >
              <X className="mr-2 h-4 w-4" />
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={!formData.nom || !formData.prix_ht}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/50"
            >
              <Save className="mr-2 h-4 w-4" />
              {editingPrestation ? "Modifier" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
