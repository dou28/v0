import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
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
  Building2,
  Search,
  Loader2,
  Eye,
  Users,
  MapPin,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface Organization {
  id: string;
  name: string;
  type: string;
  description?: string; // Pas dans la DB pour l'instant
  address?: string; // Pas dans la DB pour l'instant
  phone?: string; // Pas dans la DB pour l'instant
  email?: string; // Pas dans la DB pour l'instant
  website?: string; // Pas dans la DB pour l'instant
  memberCount?: number;
  vehicleCount?: number;
  driverCount?: number;
  createdAt?: string;
  status: "active" | "inactive";
  isDeleted?: boolean;
}

export function OrganizationManagement() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [filteredOrgs, setFilteredOrgs] = useState<Organization[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);

  // Dialogues
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    type: "fleet",
    description: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    status: "active" as "active" | "inactive",
  });

  // Charger les organisations
  const loadOrganizations = async () => {
    try {
      setLoading(true);
      console.log("📡 Chargement des organisations...");

      let query = supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      // Si on ne veut pas voir les supprimés, on filtre.
      // Mais pour permettre le toggle rapide sans rechargement, on pourrait tout charger.
      // Vu que c'est une page admin, chargeons tout et filtrons côté client.
      // OU on recharge quand showDeleted change. Faisons le rechargement pour être propre.
      
      if (!showDeleted) {
        query = query.eq('is_deleted', false);
      }

      const { data, error } = await query;

      if (error) throw error;

      const mappedOrgs: Organization[] = data.map(org => ({
        id: org.id,
        name: org.name,
        type: org.type || 'fleet',
        status: org.is_deleted ? 'inactive' : 'active',
        createdAt: org.created_at,
        memberCount: 0, 
        vehicleCount: 0,
        driverCount: 0,
        description: org.description,
        address: org.address,
        phone: org.phone,
        email: org.email,
        website: org.website,
        isDeleted: org.is_deleted // Ajoutons cette propriété à l'interface
      }));

      console.log("✅ Organisations chargées:", mappedOrgs.length);
      setOrganizations(mappedOrgs);
      setFilteredOrgs(mappedOrgs);
    } catch (error) {
      console.error("❌ Erreur:", error);
      toast.error("Impossible de charger les organisations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrganizations();
  }, [showDeleted]);

  // Restaurer une organisation
  const handleRestore = async (org: Organization) => {
    try {
      const { error } = await supabase
        .from('organizations')
        .update({ is_deleted: false, deleted_at: null })
        .eq('id', org.id);

      if (error) throw error;

      toast.success("Organisation restaurée");
      await loadOrganizations();
    } catch (error) {
      console.error("Error restoring org:", error);
      toast.error("Erreur lors de la restauration");
    }
  };

  // Filtrage
  useEffect(() => {
    let filtered = organizations;

    if (searchQuery) {
      filtered = filtered.filter(
        (org) =>
          org.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredOrgs(filtered);
  }, [searchQuery, organizations]);

  // Ajouter une organisation
  const handleAdd = () => {
    setFormData({
      name: "",
      type: "fleet",
      description: "",
      address: "",
      phone: "",
      email: "",
      website: "",
      status: "active",
    });
    setAddDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    if (!formData.name) {
      toast.error("Le nom est requis");
      return;
    }

    try {
      console.log("➕ Création organisation:", formData.name);

      const { data: userData } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name: formData.name,
          type: formData.type,
          description: formData.description,
          address: formData.address,
          phone: formData.phone,
          email: formData.email,
          website: formData.website,
          created_by: userData.user?.id,
          status: 'active',
          is_deleted: false
        })
        .select()
        .single();

      if (error) throw error;
      
      // Ajouter l'utilisateur courant comme membre (admin/creator)
      if (userData.user && data) {
         await supabase.from('organization_members').insert({
             organization_id: data.id,
             user_id: userData.user.id,
             role: 'admin' // ou 'owner' selon votre schéma
         });
      }

      console.log("✅ Organisation créée:", data);

      toast.success(`Organisation ${formData.name} créée avec succès !`);
      setAddDialogOpen(false);
      await loadOrganizations();
    } catch (error) {
      console.error("❌ Erreur création:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la création"
      );
    }
  };

  // Voir une organisation
  const handleView = (org: Organization) => {
    setSelectedOrg(org);
    setViewDialogOpen(true);
  };

  // Éditer une organisation
  const handleEdit = (org: Organization) => {
    setSelectedOrg(org);
    setFormData({
      name: org.name,
      type: org.type,
      description: org.description || "",
      address: org.address || "",
      phone: org.phone || "",
      email: org.email || "",
      website: org.website || "",
      status: org.status,
    });
    setEditDialogOpen(true);
  };

  const handleSubmitEdit = async () => {
    if (!selectedOrg) return;

    if (!formData.name) {
      toast.error("Le nom est requis");
      return;
    }

    try {
      console.log("✏️ Modification organisation:", selectedOrg.id);

      const { error } = await supabase
        .from('organizations')
        .update({
          name: formData.name,
          type: formData.type,
          description: formData.description,
          address: formData.address,
          phone: formData.phone,
          email: formData.email,
          website: formData.website
        })
        .eq('id', selectedOrg.id);

      if (error) throw error;

      console.log("✅ Organisation modifiée");
      toast.success("Organisation modifiée avec succès !");
      setEditDialogOpen(false);
      await loadOrganizations();
    } catch (error) {
      console.error("❌ Erreur modification:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la modification"
      );
    }
  };

  // Supprimer une organisation
  const handleDelete = async (org: Organization) => {
    const confirmed = confirm(
      `⚠️ SUPPRIMER DÉFINITIVEMENT ${org.name.toUpperCase()} ?\n\n` +
        `⚠️ ATTENTION : Cette action est IRRÉVERSIBLE !\n` +
        `L'organisation et toutes ses données seront supprimées de Supabase.\n\n` +
        `Continuer ?`
    );

    if (!confirmed) return;

    try {
      console.log("🗑️ Suppression DÉFINITIVE organisation:", org.id);

      // ⚠️ SUPPRESSION RÉELLE (pas soft delete)
      const { error } = await supabase
        .from('organizations')
        .delete()
        .eq('id', org.id);

      if (error) throw error;

      console.log("✅ Organisation supprimée définitivement de Supabase");
      toast.success(`${org.name} a été supprimée définitivement`);
      await loadOrganizations();
    } catch (error) {
      console.error("❌ Erreur suppression:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la suppression"
      );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">
            Chargement des organisations...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des organisations</h2>
          <p className="text-muted-foreground">
            Gérez vos entreprises et leurs informations
          </p>
        </div>
        <Button onClick={handleAdd} className="shadow-3d-strong">
          <Plus className="mr-2 h-4 w-4" />
          Nouvelle organisation
        </Button>
      </div>

      {/* Filtres */}
      <Card className="p-4 glass-card">
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher une organisation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button
            variant={showDeleted ? "destructive" : "outline"}
            onClick={() => setShowDeleted(!showDeleted)}
            className="whitespace-nowrap"
          >
            {showDeleted ? "Masquer supprimés" : "Voir supprimés"}
          </Button>
        </div>
      </Card>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/20">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{organizations.length}</p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-green-500/20">
              <TrendingUp className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Actives</p>
              <p className="text-2xl font-bold">
                {organizations.filter((o) => o.status === "active").length}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20">
              <Users className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Membres</p>
              <p className="text-2xl font-bold">
                {organizations.reduce((sum, o) => sum + (o.memberCount || 0), 0)}
              </p>
            </div>
          </div>
        </Card3D>

        <Card3D className="glass-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-purple-500/20">
              <Calendar className="h-6 w-6 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Ce mois</p>
              <p className="text-2xl font-bold">
                {
                  organizations.filter(
                    (o) =>
                      o.createdAt &&
                      new Date(o.createdAt).getMonth() === new Date().getMonth()
                  ).length
                }
              </p>
            </div>
          </div>
        </Card3D>
      </div>

      {/* Grille des organisations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {filteredOrgs.length === 0 ? (
            <div className="col-span-full text-center p-12 text-muted-foreground">
              Aucune organisation trouvée
            </div>
          ) : (
            filteredOrgs.map((org, index) => (
              <motion.div
                key={org.id}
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
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center">
                          <Building2 className="h-6 w-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{org.name}</h3>
                          <Badge
                            variant={
                              org.status === "active" ? "default" : "secondary"
                            }
                            className="mt-1"
                          >
                            {org.status === "active" ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    {org.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {org.description}
                      </p>
                    )}

                    {/* Informations */}
                    <div className="space-y-2 text-sm">
                      {org.address && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span className="truncate">{org.address}</span>
                        </div>
                      )}
                      {org.email && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="h-4 w-4" />
                          <span className="truncate">{org.email}</span>
                        </div>
                      )}
                      {org.phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-4 w-4" />
                          <span>{org.phone}</span>
                        </div>
                      )}
                    </div>

                    {/* Statistiques */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">
                          Membres
                        </p>
                        <p className="text-lg font-bold">
                          {org.memberCount || 0}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">
                          Véhicules
                        </p>
                        <p className="text-lg font-bold">
                          {org.vehicleCount || 0}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">
                          Chauffeurs
                        </p>
                        <p className="text-lg font-bold">
                          {org.driverCount || 0}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      {org.isDeleted ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRestore(org)}
                          className="flex-1 hover:bg-green-500/10 hover:text-green-400"
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Restaurer
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleView(org)}
                            className="flex-1 hover:bg-blue-500/10 hover:text-blue-400"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(org)}
                            className="flex-1 hover:bg-yellow-500/10 hover:text-yellow-400"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(org)}
                            className="flex-1 hover:bg-red-500/10 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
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
            <DialogTitle>Détails de l'organisation</DialogTitle>
            <DialogDescription>
              Informations complètes sur {selectedOrg?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedOrg && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-accent/50">
                <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center">
                  <Building2 className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{selectedOrg.name}</h3>
                  <Badge
                    variant={
                      selectedOrg.status === "active" ? "default" : "secondary"
                    }
                  >
                    {selectedOrg.status === "active" ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Adresse</Label>
                  <p className="text-sm">
                    {selectedOrg.address || "Non renseignée"}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="text-sm">{selectedOrg.email || "Non renseigné"}</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Téléphone</Label>
                  <p className="text-sm">{selectedOrg.phone || "Non renseigné"}</p>
                </div>

                <div className="space-y-1">
                  <Label className="text-muted-foreground">Site web</Label>
                  <p className="text-sm">
                    {selectedOrg.website || "Non renseigné"}
                  </p>
                </div>
              </div>

              {selectedOrg.description && (
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="text-sm">{selectedOrg.description}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-accent/30">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Membres</p>
                  <p className="text-2xl font-bold">
                    {selectedOrg.memberCount || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Véhicules</p>
                  <p className="text-2xl font-bold">
                    {selectedOrg.vehicleCount || 0}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Chauffeurs</p>
                  <p className="text-2xl font-bold">
                    {selectedOrg.driverCount || 0}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Ajouter */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="glass-card max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nouvelle organisation</DialogTitle>
            <DialogDescription>
              Créer une nouvelle organisation dans le système
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="add-name">Nom de l'organisation *</Label>
              <Input
                id="add-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Entreprise ABC"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-description">Description</Label>
              <Textarea
                id="add-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Description de l'organisation..."
                rows={3}
              />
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
                  placeholder="contact@entreprise.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-phone">Téléphone</Label>
                <Input
                  id="add-phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+33 1 23 45 67 89"
                />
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
              <Label htmlFor="add-website">Site web</Label>
              <Input
                id="add-website"
                value={formData.website}
                onChange={(e) =>
                  setFormData({ ...formData, website: e.target.value })
                }
                placeholder="https://www.entreprise.com"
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
        <DialogContent className="glass-card max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modifier l'organisation</DialogTitle>
            <DialogDescription>
              Modifier les informations de {selectedOrg?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nom de l'organisation *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-type">Type d'organisation</Label>
              <Select
                value={formData.type}
                onValueChange={(value) =>
                  setFormData({ ...formData, type: value })
                }
              >
                <SelectTrigger id="edit-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fleet">Gestion de Flotte</SelectItem>
                  <SelectItem value="mechanic">Mécanique et Carrosserie (ancien)</SelectItem>
                  <SelectItem value="Mécanique et Carrosserie">Mécanique et Carrosserie</SelectItem>
                  <SelectItem value="transport">Transport</SelectItem>
                  <SelectItem value="dealership">Concessionnaire</SelectItem>
                  <SelectItem value="multi-management">Gestion Multi</SelectItem>
                  <SelectItem value="budget">Gestion Budgétaire</SelectItem>
                  <SelectItem value="taxi-fleet">Flotte de Taxi</SelectItem>
                  <SelectItem value="planning">Planning & Dispatch</SelectItem>
                  <SelectItem value="entreprise">Entreprise</SelectItem>
                  <SelectItem value="association">Association</SelectItem>
                  <SelectItem value="administration">Administration</SelectItem>
                  <SelectItem value="independant">Indépendant</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Description de l'organisation..."
                rows={3}
              />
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
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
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
              <Label htmlFor="edit-website">Site web</Label>
              <Input
                id="edit-website"
                value={formData.website}
                onChange={(e) =>
                  setFormData({ ...formData, website: e.target.value })
                }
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