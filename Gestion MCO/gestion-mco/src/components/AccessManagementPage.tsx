import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Shield, Search, Plus, Trash2, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { getAllUserPermissions, revokeUserPermission, logActivity } from "../utils/supabase/helpers";
import { supabase } from "../utils/supabase/client";
import { formatDateFr } from "@/utils/formatters";

interface UserPermission {
  id: string;
  user_id: string;
  permission_name: string;
  resource: string;
  created_at: string;
  user_profiles?: {
    name: string;
    email: string;
  };
}

export function AccessManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [permissions, setPermissions] = useState<UserPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Dialogue d'ajout
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    userId: "",
    permissionName: "view",
    resource: "",
  });
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);

  useEffect(() => {
    loadPermissions();
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, name, email')
        .order('name');
      
      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error("❌ Erreur chargement utilisateurs:", error);
    }
  };

  const loadPermissions = async () => {
    try {
      setLoading(true);
      console.log("📥 Chargement des permissions...");
      
      const perms = await getAllUserPermissions();
      setPermissions(perms);
      
      console.log(`✅ ${perms.length} permissions chargées`);
    } catch (error) {
      console.error("❌ Erreur chargement permissions:", error);
      toast.error("Erreur lors du chargement des permissions");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPermissions();
    setRefreshing(false);
    toast.success("Liste actualisée");
  };

  const filteredPermissions = permissions.filter(perm =>
    perm.user_profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    perm.user_profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    perm.permission_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    perm.resource?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddPermission = () => {
    setAddDialogOpen(true);
  };

  const handleCreatePermission = async () => {
    if (!addForm.userId || !addForm.permissionName || !addForm.resource) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    try {
      setLoading(true);
      console.log("🆕 Ajout permission:", addForm);

      const { error } = await supabase
        .from('user_permissions')
        .insert({
          user_id: addForm.userId,
          permission_name: addForm.permissionName,
          resource: addForm.resource,
        });

      if (error) throw error;

      const user = users.find(u => u.id === addForm.userId);
      toast.success(`Permission ajoutée pour ${user?.name || "l'utilisateur"} !`);
      await logActivity("Ajout permission", `${addForm.permissionName} sur ${addForm.resource}`, "create");
      
      // Réinitialiser le formulaire
      setAddForm({ userId: "", permissionName: "view", resource: "" });
      setAddDialogOpen(false);
      
      // Recharger la liste
      await loadPermissions();
    } catch (error: any) {
      console.error("❌ Erreur ajout permission:", error);
      toast.error(error.message || "Erreur lors de l'ajout");
    } finally {
      setLoading(false);
    }
  };

  const handleRevokePermission = async (permissionId: string) => {
    const perm = permissions.find(p => p.id === permissionId);
    if (!perm) return;
    
    if (!confirm(`Voulez-vous vraiment révoquer cette permission ?\n\nUtilisateur: ${perm.user_profiles?.name}\nRessource: ${perm.resource}`)) {
      return;
    }

    try {
      console.log("🗑️ Révocation permission:", permissionId);
      const success = await revokeUserPermission(permissionId, perm.resource);
      
      if (success) {
        setPermissions(permissions.filter(p => p.id !== permissionId));
        toast.success(`Permission révoquée`);
      } else {
        toast.error("Erreur lors de la révocation");
      }
    } catch (error) {
      console.error("❌ Erreur révocation:", error);
      toast.error("Erreur lors de la révocation");
    }
  };

  const getPermissionBadge = (permissionName: string) => {
    switch (permissionName) {
      case "view":
        return <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">Lecture</Badge>;
      case "edit":
        return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">Édition</Badge>;
      case "delete":
        return <Badge className="bg-red-500/20 text-red-300 border-red-500/30">Suppression</Badge>;
      case "admin":
        return <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">Admin</Badge>;
      default:
        return <Badge>{permissionName}</Badge>;
    }
  };

  if (loading && permissions.length === 0) {
    return (
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="text-3xl font-bold tracking-tight">Gestion des accès</h2>
          <p className="text-muted-foreground">Contrôle des permissions utilisateurs</p>
        </motion.div>
        <Card className="p-12 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="ml-3 text-muted-foreground">Chargement...</span>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Gestion des accès</h2>
            <p className="text-muted-foreground">Contrôle des permissions utilisateurs</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button onClick={handleRefresh} variant="outline" size="sm" disabled={refreshing} className="border-white/10">
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          <Button onClick={handleAddPermission} size="sm" className="bg-gradient-to-r from-purple-500 to-indigo-500">
            <Plus className="h-4 w-4 mr-2" />
            Ajouter une permission
          </Button>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative"
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher par utilisateur, permission ou ressource..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-white/10 backdrop-blur-xl border-white/10"
        />
      </motion.div>

      {/* Permissions Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="overflow-hidden bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50 border-b border-white/10">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Utilisateur</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Permission</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Ressource</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Date d'ajout</th>
                  <th className="text-right p-4 text-sm font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      {searchTerm ? "Aucune permission trouvée" : "Aucune permission"}
                    </td>
                  </tr>
                ) : (
                  filteredPermissions.map((perm, index) => (
                    <motion.tr
                      key={perm.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.05 }}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                            {perm.user_profiles?.name?.split(" ").map(n => n[0]).join("") || "?"}
                          </div>
                          <div>
                            <p className="font-medium">{perm.user_profiles?.name || "Inconnu"}</p>
                            <p className="text-xs text-muted-foreground">{perm.user_profiles?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">{getPermissionBadge(perm.permission_name)}</td>
                      <td className="p-4 text-muted-foreground">{perm.resource}</td>
                      <td className="p-4 text-muted-foreground text-sm">
                        {formatDateFr(perm.created_at)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-300"
                            onClick={() => handleRevokePermission(perm.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10">
            <p className="text-sm text-muted-foreground mb-1">Total permissions</p>
            <p className="text-3xl font-bold">{permissions.length}</p>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10">
            <p className="text-sm text-muted-foreground mb-1">Utilisateurs avec accès</p>
            <p className="text-3xl font-bold">{new Set(permissions.map(p => p.user_id)).size}</p>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10">
            <p className="text-sm text-muted-foreground mb-1">Ressources protégées</p>
            <p className="text-3xl font-bold">{new Set(permissions.map(p => p.resource)).size}</p>
          </Card>
        </motion.div>
      </div>

      {/* Dialog d'ajout de permission */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle>Ajouter une permission</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="userId">Utilisateur</Label>
              <Select value={addForm.userId} onValueChange={(v) => setAddForm({ ...addForm, userId: v })}>
                <SelectTrigger className="bg-slate-800/50 border-white/10">
                  <SelectValue placeholder="Sélectionner un utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="permissionName">Type de permission</Label>
              <Select value={addForm.permissionName} onValueChange={(v) => setAddForm({ ...addForm, permissionName: v })}>
                <SelectTrigger className="bg-slate-800/50 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="view">Lecture</SelectItem>
                  <SelectItem value="edit">Édition</SelectItem>
                  <SelectItem value="delete">Suppression</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="resource">Ressource</Label>
              <Input
                id="resource"
                value={addForm.resource}
                onChange={(e) => setAddForm({ ...addForm, resource: e.target.value })}
                placeholder="vehicles, drivers, budget..."
                className="bg-slate-800/50 border-white/10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} className="border-white/10">
              Annuler
            </Button>
            <Button onClick={handleCreatePermission} disabled={loading} className="bg-gradient-to-r from-purple-500 to-indigo-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
