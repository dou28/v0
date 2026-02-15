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
import { UserCircle, Plus, Edit2, Trash2, Save, X, Building2, User, Mail, Phone, MapPin, FileText } from "lucide-react";
import { formatNomFamille, formatTitleCase } from "@/utils/formatters";

interface Client {
  id: string;
  type: "particulier" | "professionnel";
  nom: string;
  prenom: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  code_postal: string | null;
  ville: string | null;
  nom_entreprise: string | null;
  siret: string | null;
  num_tva: string | null;
  taux_tva: number;
  appliquer_tva: boolean;
  notes: string | null;
  actif: boolean;
  created_at: string;
}

interface ClientsManagerProps {
  organizationId: string;
  userRole: string;
}

export function ClientsManager({ organizationId, userRole }: ClientsManagerProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  // Formulaire
  const [formData, setFormData] = useState({
    type: "particulier" as "particulier" | "professionnel",
    nom: "",
    prenom: "",
    telephone: "",
    email: "",
    adresse: "",
    code_postal: "",
    ville: "",
    nom_entreprise: "",
    siret: "",
    num_tva: "",
    taux_tva: "20",
    appliquer_tva: true,
    notes: "",
    actif: true,
  });

  // Charger les clients
  useEffect(() => {
    console.log("🔍 ClientsManager: organizationId =", organizationId);
    if (organizationId) {
      loadClients();
    } else {
      console.warn("⚠️ ClientsManager: organizationId est undefined !");
      setLoading(false);
      setClients([]);
    }
  }, [organizationId]);

  const loadClients = async () => {
    if (!organizationId) {
      console.error("❌ ClientsManager: Impossible de charger sans organizationId");
      toast.error("Organization ID manquant. Veuillez sélectionner une organisation.");
      return;
    }

    try {
      console.log("📊 ClientsManager: Chargement clients pour org:", organizationId);
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("organization_id", organizationId)
        .order("nom", { ascending: true });

      if (error) throw error;
      console.log("✅ ClientsManager: Clients chargés:", data?.length || 0);
      setClients(data || []);
    } catch (error) {
      console.error("❌ Erreur chargement clients:", error);
      toast.error("Impossible de charger les clients");
    } finally {
      setLoading(false);
    }
  };

  // Ajouter/Modifier client
  const handleSave = async () => {
    try {
      const clientData = {
        organization_id: organizationId,
        type: formData.type,
        nom: formData.nom,
        prenom: formData.prenom || null,
        telephone: formData.telephone || null,
        email: formData.email || null,
        adresse: formData.adresse || null,
        code_postal: formData.code_postal || null,
        ville: formData.ville || null,
        nom_entreprise: formData.type === "professionnel" ? formData.nom_entreprise : null,
        siret: formData.type === "professionnel" ? formData.siret : null,
        num_tva: formData.type === "professionnel" ? formData.num_tva : null,
        taux_tva: parseFloat(formData.taux_tva),
        appliquer_tva: formData.appliquer_tva,
        notes: formData.notes || null,
        actif: formData.actif,
      };

      if (editingClient) {
        // Modification
        const { error } = await supabase
          .from("clients")
          .update(clientData)
          .eq("id", editingClient.id);

        if (error) throw error;
        toast.success("Client modifié !");
      } else {
        // Création
        const { error } = await supabase
          .from("clients")
          .insert(clientData);

        if (error) throw error;
        toast.success("Client créé !");
      }

      loadClients();
      resetForm();
      setShowDialog(false);
    } catch (error) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  // Supprimer client
  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce client ?")) return;

    try {
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("Client supprimé");
      loadClients();
    } catch (error) {
      console.error("Erreur suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  // Éditer client
  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      type: client.type,
      nom: client.nom,
      prenom: client.prenom || "",
      telephone: client.telephone || "",
      email: client.email || "",
      adresse: client.adresse || "",
      code_postal: client.code_postal || "",
      ville: client.ville || "",
      nom_entreprise: client.nom_entreprise || "",
      siret: client.siret || "",
      num_tva: client.num_tva || "",
      taux_tva: client.taux_tva.toString(),
      appliquer_tva: client.appliquer_tva,
      notes: client.notes || "",
      actif: client.actif,
    });
    setShowDialog(true);
  };

  // Reset formulaire
  const resetForm = () => {
    setFormData({
      type: "particulier",
      nom: "",
      prenom: "",
      telephone: "",
      email: "",
      adresse: "",
      code_postal: "",
      ville: "",
      nom_entreprise: "",
      siret: "",
      num_tva: "",
      taux_tva: "20",
      appliquer_tva: true,
      notes: "",
      actif: true,
    });
    setEditingClient(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <UserCircle className="h-12 w-12 text-purple-400" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Gestion des Clients
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Particuliers et Professionnels
          </p>
        </div>

        <Button
          onClick={() => {
            resetForm();
            setShowDialog(true);
          }}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/50"
        >
          <Plus className="mr-2 h-4 w-4" />
          Nouveau Client
        </Button>
      </motion.div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-lg hover:shadow-purple-500/20 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{clients.filter(c => c.type === "particulier" && c.actif).length}</p>
                  <p className="text-xs text-muted-foreground">Particuliers</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-lg hover:shadow-purple-500/20 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600">
                  <Building2 className="h-4 w-4 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{clients.filter(c => c.type === "professionnel" && c.actif).length}</p>
                  <p className="text-xs text-muted-foreground">Professionnels</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="backdrop-blur-xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-400/30 shadow-lg hover:shadow-blue-500/20 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600">
                  <UserCircle className="h-4 w-4 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">{clients.filter(c => c.actif).length}</p>
                  <p className="text-xs text-muted-foreground">Total actifs</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="backdrop-blur-xl bg-white/5 border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white">Liste des Clients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-white/10 hover:bg-white/5">
                    <TableHead className="text-purple-300 font-semibold">Type</TableHead>
                    <TableHead className="text-purple-300 font-semibold">Nom/Entreprise</TableHead>
                    <TableHead className="text-purple-300 font-semibold">Contact</TableHead>
                    <TableHead className="text-purple-300 font-semibold">TVA</TableHead>
                    <TableHead className="text-purple-300 font-semibold text-center">Statut</TableHead>
                    {(userRole === "admin" || userRole === "manager") && (
                      <TableHead className="text-purple-300 font-semibold text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {clients.map((client, index) => (
                      <motion.tr
                        key={client.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className="border-b border-white/5 hover:bg-white/5 transition-colors"
                      >
                        <TableCell>
                          {client.type === "particulier" ? (
                            <Badge className="bg-gradient-to-r from-blue-500 to-blue-600 border-0 text-white">
                              <User className="h-3 w-3 mr-1" />
                              Particulier
                            </Badge>
                          ) : (
                            <Badge className="bg-gradient-to-r from-purple-500 to-purple-600 border-0 text-white">
                              <Building2 className="h-3 w-3 mr-1" />
                              Professionnel
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-white">
                              {client.type === "professionnel" && client.nom_entreprise 
                                ? formatTitleCase(client.nom_entreprise)
                                : `${formatTitleCase(client.prenom || "")} ${formatNomFamille(client.nom)}`.trim()}
                            </p>
                            {client.type === "professionnel" && client.siret && (
                              <p className="text-xs text-muted-foreground mt-1">SIRET: {client.siret}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {client.email && (
                              <div className="flex items-center gap-1 text-sm text-cyan-400">
                                <Mail className="h-3 w-3" />
                                <span>{client.email}</span>
                              </div>
                            )}
                            {client.telephone && (
                              <div className="flex items-center gap-1 text-sm text-blue-400">
                                <Phone className="h-3 w-3" />
                                <span>{client.telephone}</span>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {client.appliquer_tva ? (
                              <span className="text-purple-400 font-semibold">{client.taux_tva}%</span>
                            ) : (
                              <Badge variant="outline" className="border-gray-500 text-gray-400">Exonéré</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {client.actif ? (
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
                                onClick={() => handleEdit(client)}
                                className="hover:bg-blue-500/20 hover:text-blue-400"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(client.id)}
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

              {clients.length === 0 && (
                <div className="text-center py-12">
                  <UserCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">Aucun client enregistré</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="backdrop-blur-xl bg-slate-900/90 border-purple-400/30 text-white shadow-2xl shadow-purple-500/20 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              {editingClient ? "Modifier" : "Nouveau"} Client
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {editingClient ? "Modifiez" : "Ajoutez"} un client particulier ou professionnel
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Type de client */}
            <div className="space-y-2">
              <Label className="text-purple-300">Type de client *</Label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: "particulier" })}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                    formData.type === "particulier"
                      ? "border-blue-500 bg-blue-500/20"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  }`}
                >
                  <User className="h-6 w-6 mx-auto mb-2 text-blue-400" />
                  <p className="font-semibold text-white">Particulier</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: "professionnel" })}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                    formData.type === "professionnel"
                      ? "border-purple-500 bg-purple-500/20"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  }`}
                >
                  <Building2 className="h-6 w-6 mx-auto mb-2 text-purple-400" />
                  <p className="font-semibold text-white">Professionnel</p>
                </button>
              </div>
            </div>

            {/* Nom d'entreprise (professionnels) */}
            {formData.type === "professionnel" && (
              <div className="space-y-2">
                <Label className="text-purple-300">Nom de l'entreprise *</Label>
                <Input
                  value={formData.nom_entreprise}
                  onChange={(e) => setFormData({ ...formData, nom_entreprise: e.target.value })}
                  placeholder="SARL Exemple"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
            )}

            {/* Nom et Prénom */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Nom *</Label>
                <Input
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  placeholder="Dupont"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-purple-300">Prénom</Label>
                <Input
                  value={formData.prenom}
                  onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                  placeholder="Jean"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
            </div>

            {/* Contact */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Téléphone</Label>
                <Input
                  value={formData.telephone}
                  onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                  placeholder="06 12 34 56 78"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-purple-300">Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contact@exemple.fr"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
            </div>

            {/* Adresse */}
            <div className="space-y-2">
              <Label className="text-purple-300">Adresse</Label>
              <Input
                value={formData.adresse}
                onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                placeholder="12 Rue de la Paix"
                className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2 col-span-1">
                <Label className="text-purple-300">Code postal</Label>
                <Input
                  value={formData.code_postal}
                  onChange={(e) => setFormData({ ...formData, code_postal: e.target.value })}
                  placeholder="75001"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label className="text-purple-300">Ville</Label>
                <Input
                  value={formData.ville}
                  onChange={(e) => setFormData({ ...formData, ville: e.target.value })}
                  placeholder="Paris"
                  className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                />
              </div>
            </div>

            {/* SIRET & TVA (professionnels) */}
            {formData.type === "professionnel" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-purple-300">SIRET</Label>
                    <Input
                      value={formData.siret}
                      onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                      placeholder="123 456 789 00012"
                      className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-purple-300">Numéro TVA</Label>
                    <Input
                      value={formData.num_tva}
                      onChange={(e) => setFormData({ ...formData, num_tva: e.target.value })}
                      placeholder="FR12345678901"
                      className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TVA */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-purple-300">Taux TVA (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.taux_tva}
                  onChange={(e) => setFormData({ ...formData, taux_tva: e.target.value })}
                  className="bg-white/5 border-purple-400/30 text-white"
                />
              </div>
              <div className="space-y-2 flex items-end">
                <label className="flex items-center gap-2 pb-2">
                  <input
                    type="checkbox"
                    checked={formData.appliquer_tva}
                    onChange={(e) => setFormData({ ...formData, appliquer_tva: e.target.checked })}
                    className="w-4 h-4 rounded border-purple-400/30 bg-white/5 text-purple-600"
                  />
                  <span className="text-purple-300">Appliquer la TVA</span>
                </label>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label className="text-purple-300">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Notes internes..."
                className="bg-white/5 border-purple-400/30 text-white placeholder:text-gray-500 min-h-[80px]"
              />
            </div>

            {/* Actif */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.actif}
                onChange={(e) => setFormData({ ...formData, actif: e.target.checked })}
                className="w-4 h-4 rounded border-purple-400/30 bg-white/5 text-purple-600"
              />
              <Label className="text-purple-300">Client actif</Label>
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
              disabled={!formData.nom}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/50"
            >
              <Save className="mr-2 h-4 w-4" />
              {editingClient ? "Modifier" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
