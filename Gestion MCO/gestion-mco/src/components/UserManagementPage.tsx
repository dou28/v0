import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Users, Search, Plus, Edit2, Trash2, Shield, UserCheck, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { getAllUserProfiles, deleteUserProfile, logActivity } from "../utils/supabase/helpers";
import { supabase } from "../utils/supabase/client";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  last_seen: string | null;
  created_at: string;
}

export function UserManagementPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // 🔐 Récupérer l'utilisateur actuel et son rôle
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  
  useEffect(() => {
    const loadCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('id, role')
          .eq('id', user.id)
          .single();
        
        console.log("👤 Utilisateur actuel:", profile);
        setCurrentUser(profile);
      }
    };
    loadCurrentUser();
  }, []);
  
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'creator';
  
  console.log("🔍 UserManagementPage - État:", { 
    currentUser, 
    isAdmin,
    canSeeAdminOption: isAdmin 
  });
  
  // Dialogue d'ajout
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user" as "admin" | "manager" | "user" | "reader",
  });

  // Dialogue d'édition
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState<{
    id: string;
    name: string;
    email: string;
    role: "admin" | "manager" | "user" | "reader";
  } | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      console.log("📥 Chargement des utilisateurs...");
      
      const profiles = await getAllUserProfiles();
      setUsers(profiles);
      
      console.log(`✅ ${profiles.length} utilisateurs chargés`);
    } catch (error) {
      console.error("❌ Erreur chargement utilisateurs:", error);
      toast.error("Erreur lors du chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
    toast.success("Liste actualisée");
  };

  const filteredUsers = users.filter(user =>
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddUser = () => {
    setAddDialogOpen(true);
  };

  const handleCreateUser = async () => {
    if (!addForm.name || !addForm.email || !addForm.password) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    try {
      setLoading(true);
      console.log("🆕 Création utilisateur avec email auto-confirmé:", addForm.email);

      // Utiliser la fonction admin pour créer l'utilisateur avec email confirmé
      const { data, error } = await supabase.rpc('admin_create_user', {
        user_email: addForm.email,
        user_password: addForm.password,
        user_name: addForm.name,
        user_role: addForm.role
      });

      if (error) {
        console.error("❌ Erreur RPC:", error);
        throw error;
      }

      // Vérifier le résultat de la fonction
      if (data && !data.success) {
        console.error("❌ Erreur fonction:", data.error);
        throw new Error(data.error);
      }

      console.log("✅ Utilisateur créé:", data);
      toast.success(`Utilisateur ${addForm.name} créé avec succès ! 🎉\nEmail confirmé automatiquement.`);
      await logActivity("Création utilisateur", addForm.name, "create");
      
      // Réinitialiser le formulaire
      setAddForm({ name: "", email: "", password: "", role: "user" });
      setAddDialogOpen(false);
      
      // Recharger la liste
      await loadUsers();
      
    } catch (error: any) {
      console.error("❌ Erreur création utilisateur:", error);
      toast.error(error.message || "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setEditForm({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as "admin" | "manager" | "user" | "reader",
      });
      setEditDialogOpen(true);
    }
  };

  const handleUpdateUser = async () => {
    if (!editForm || !editForm.name || !editForm.email) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    try {
      setLoading(true);
      console.log("✏️ Mise à jour utilisateur:", editForm);

      const { error } = await supabase
        .from('user_profiles')
        .update({
          name: editForm.name,
          email: editForm.email,
          role: editForm.role,
        } as any)
        .eq('id', editForm.id);

      if (error) throw error;

      toast.success(`Utilisateur ${editForm.name} mis à jour !`);
      await logActivity("Modification utilisateur", editForm.name, "update");
      
      // Fermer le dialogue
      setEditDialogOpen(false);
      setEditForm(null);
      
      // Recharger la liste
      await loadUsers();
    } catch (error: any) {
      console.error("❌ Erreur mise à jour utilisateur:", error);
      toast.error(error.message || "Erreur lors de la mise à jour");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    if (!confirm(`Voulez-vous vraiment supprimer ${user.name} ?\n\n⚠️ Cette action est irréversible.`)) {
      return;
    }

    try {
      console.log("🗑️ Suppression utilisateur:", userId);
      const success = await deleteUserProfile(userId, user.name);
      
      if (success) {
        setUsers(users.filter(u => u.id !== userId));
        toast.success(`${user.name} a été supprimé`);
      } else {
        toast.error("Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("❌ Erreur suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const getStatus = (lastSeen: string | null) => {
    if (!lastSeen) return "inactive";
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    return new Date(lastSeen) > fiveMinutesAgo ? "active" : "inactive";
  };

  const getLastSeenText = (lastSeen: string | null) => {
    if (!lastSeen) return "Jamais connecté";
    const date = new Date(lastSeen);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 5) return "En ligne";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)}h`;
    return `Il y a ${Math.floor(minutes / 1440)} jours`;
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-red-500/20 text-red-300 border-red-500/30">Admin</Badge>;
      case "manager":
        return <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">Manager</Badge>;
      default:
        return <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">Utilisateur</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    return status === "active" ? (
      <Badge className="bg-green-500/20 text-green-300 border-green-500/30">Actif</Badge>
    ) : (
      <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">Inactif</Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Gestion des utilisateurs</h2>
            <p className="text-muted-foreground">Gérez les comptes et les permissions</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh} 
            disabled={refreshing}
            className="border-white/10"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          <Button className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 shadow-lg" onClick={handleAddUser}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvel utilisateur
          </Button>
        </div>
      </motion.div>

      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher un utilisateur..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800/50 border-white/10"
            />
          </div>
        </Card>
      </motion.div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {loading ? (
          <Card className="p-12 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
            <span className="ml-3 text-muted-foreground">Chargement des utilisateurs...</span>
          </Card>
        ) : (
        <Card className="overflow-hidden bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50 border-b border-white/10">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Utilisateur</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Email</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Rôle</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Statut</th>
                  <th className="text-left p-4 text-sm font-semibold text-muted-foreground">Dernière connexion</th>
                  <th className="text-right p-4 text-sm font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      {searchTerm ? "Aucun utilisateur trouvé" : "Aucun utilisateur"}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user, index) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                          {user.name.split(" ").map(n => n[0]).join("")}
                        </div>
                        <span className="font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">{user.email}</td>
                    <td className="p-4">{getRoleBadge(user.role)}</td>
                    <td className="p-4">{getStatusBadge(getStatus(user.last_seen))}</td>
                    <td className="p-4 text-muted-foreground text-sm">{getLastSeenText(user.last_seen)}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => handleEditUser(user.id)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-400 hover:text-red-300" onClick={() => handleDeleteUser(user.id)}>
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
        )}
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/20 rounded-lg">
                <Users className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total utilisateurs</p>
                <p className="text-2xl font-bold">{users.length}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <UserCheck className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Actifs</p>
                <p className="text-2xl font-bold">{users.filter(u => u.status === "active").length}</p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="p-4 bg-white/10 backdrop-blur-xl border-white/10 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Shield className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Administrateurs</p>
                <p className="text-2xl font-bold">{users.filter(u => u.role === "admin").length}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Dialog d'ajout d'utilisateur */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle>Créer un nouvel utilisateur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-cyan-300 font-semibold">Nom complet</Label>
              <Input
                id="name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="Jean Dupont"
                className="bg-slate-800/90 border-cyan-500/30 text-white h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-cyan-300 font-semibold">Email</Label>
              <Input
                id="email"
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                placeholder="jean.dupont@example.com"
                className="bg-slate-800/90 border-cyan-500/30 text-white h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-cyan-300 font-semibold">Mot de passe ⚠️</Label>
              <Input
                id="password"
                type="password"
                value={addForm.password}
                onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                placeholder="Min. 8 caractères"
                className="bg-slate-800/90 border-2 border-orange-500/40 text-white h-11 focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-xs text-orange-300/70 italic">
                💡 Le mot de passe doit contenir au moins 8 caractères
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role" className="text-cyan-300 font-semibold">Rôle</Label>
              <Select value={addForm.role} onValueChange={(v: any) => setAddForm({ ...addForm, role: v })}>
                <SelectTrigger className="bg-slate-800/90 border-2 border-cyan-500/30 text-white hover:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500 h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent 
                  className="bg-white/10 border-2 border-cyan-500/50 text-white"
                  position="popper"
                  sideOffset={8}
                  style={{ zIndex: 999999 }}
                >
                  <SelectItem value="reader" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-gray-500 text-gray-300 bg-white/5">Lecteur</Badge>
                      <span className="text-xs text-gray-400">Lecture seule</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="user" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-blue-500 text-blue-300 bg-blue-900/50">Utilisateur</Badge>
                      <span className="text-xs text-gray-400">Accès standard</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="manager" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-green-500 text-green-300 bg-green-900/50">Manager</Badge>
                      <span className="text-xs text-gray-400">Gestion d'équipe</span>
                    </div>
                  </SelectItem>
                  {isAdmin && (
                    <SelectItem value="admin" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-purple-500 text-purple-300 bg-purple-900/50">Administrateur</Badge>
                        <span className="text-xs text-gray-400">Tous les droits</span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              
              {/* Info pour les non-admins */}
              {!isAdmin && (
                <p className="text-xs text-muted-foreground italic mt-1">
                  ℹ️ Seul un administrateur peut créer des comptes Admin
                </p>
              )}
              
              {/* Debug info */}
              <p className="text-xs font-mono mt-2">
                <span className={isAdmin ? "text-green-400" : "text-red-400"}>
                  Votre rôle : {currentUser?.role} {isAdmin ? "✅ ADMIN" : "❌ NON-ADMIN"}
                </span>
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} className="border-white/10">
              Annuler
            </Button>
            <Button onClick={handleCreateUser} disabled={loading} className="bg-gradient-to-r from-indigo-500 to-purple-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Créer l'utilisateur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog d'édition d'utilisateur */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle>Modifier l'utilisateur</DialogTitle>
          </DialogHeader>
          {editForm && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nom complet</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Jean Dupont"
                  className="bg-slate-800/50 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  placeholder="jean.dupont@example.com"
                  className="bg-slate-800/50 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role" className="text-cyan-300 font-semibold">Rôle</Label>
                <Select 
                  value={editForm.role} 
                  onValueChange={(v: any) => setEditForm({ ...editForm, role: v })}
                  disabled={editForm.id === currentUser?.id}
                >
                  <SelectTrigger className="bg-slate-800/90 border-2 border-cyan-500/30 text-white hover:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500 h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent 
                    className="bg-white/10 border-2 border-cyan-500/50 text-white"
                    position="popper"
                    sideOffset={8}
                    style={{ zIndex: 999999 }}
                  >
                    <SelectItem value="reader" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-gray-500 text-gray-300 bg-white/5">Lecteur</Badge>
                        <span className="text-xs text-gray-400">Lecture seule</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="user" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-blue-500 text-blue-300 bg-blue-900/50">Utilisateur</Badge>
                        <span className="text-xs text-gray-400">Accès standard</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="manager" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-green-500 text-green-300 bg-green-900/50">Manager</Badge>
                        <span className="text-xs text-gray-400">Gestion d'équipe</span>
                      </div>
                    </SelectItem>
                    {isAdmin && (
                      <SelectItem value="admin" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="border-purple-500 text-purple-300 bg-purple-900/50">Administrateur</Badge>
                          <span className="text-xs text-gray-400">Tous les droits</span>
                        </div>
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                
                {/* Messages d'alerte */}
                {editForm.id === currentUser?.id && (
                  <p className="text-xs text-yellow-500 italic mt-1">
                    ⚠️ Vous ne pouvez pas modifier votre propre rôle
                  </p>
                )}
                {!isAdmin && editForm.id !== currentUser?.id && (
                  <p className="text-xs text-muted-foreground italic mt-1">
                    ℹ️ Seul un administrateur peut attribuer le rôle Admin
                  </p>
                )}
                
                {/* Debug info */}
                <div className="space-y-1 mt-2">
                  <p className="text-xs font-mono">
                    <span className={isAdmin ? "text-green-400" : "text-red-400"}>
                      Votre rôle : {currentUser?.role} {isAdmin ? "✅ ADMIN" : "❌ NON-ADMIN"}
                    </span>
                  </p>
                  <p className="text-xs text-blue-400 font-mono">
                    Utilisateur édité : {editForm.id === currentUser?.id ? "VOUS-MÊME" : "Autre utilisateur"}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="border-white/10">
              Annuler
            </Button>
            <Button onClick={handleUpdateUser} disabled={loading} className="bg-gradient-to-r from-indigo-500 to-purple-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Mettre à jour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
