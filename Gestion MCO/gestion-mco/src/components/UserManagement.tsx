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
  Users,
  Mail,
  Shield,
  Search,
  UserCog,
  Loader2,
  AlertTriangle,
  Eye,
  CheckCircle2,
  XCircle,
  Building2,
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
import { supabase } from "@/utils/supabase/client";
import { UserOrganizationsManager } from "./UserOrganizationsManager";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user" | "reader";
  status?: "active" | "inactive";
  isOnline?: boolean;
  lastSeen?: string;
  createdAt?: string;
}

interface UserManagementProps {
  currentUserRole?: 'user' | 'admin' | 'creator' | 'reader';
  currentUserId?: string;
}

export function UserManagement({ currentUserRole = 'user', currentUserId }: UserManagementProps = {}) {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  
  // 🐛 DEBUG : Log au montage du composant
  console.log("🔍 UserManagement - Props reçues:", {
    currentUserRole,
    currentUserId,
    typeOfRole: typeof currentUserRole,
    isAdminCalc: currentUserRole === 'admin' || currentUserRole === 'creator'
  });
  
  // Protection : Seuls les admins peuvent attribuer le rôle admin
  const isCurrentUserAdmin = currentUserRole === 'admin' || currentUserRole === 'creator';
  
  // Protection : Un utilisateur ne peut pas modifier son propre rôle
  const canEditUserRole = (userId: string) => {
    if (!currentUserId) {
      console.log("⚠️ currentUserId est undefined, autorisation par défaut");
      return true; // Si on n'a pas l'ID de l'utilisateur actuel, on autorise
    }
    const canEdit = currentUserId !== userId;
    console.log("🔐 Vérification édition rôle:", { 
      currentUserId, 
      targetUserId: userId, 
      canEdit,
      areSame: currentUserId === userId
    });
    return canEdit;
  };
  const [filterRole, setFilterRole] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [cleaningUp, setCleaningUp] = useState(false);

  // Dialogues
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [orgsDialogOpen, setOrgsDialogOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user" as "admin" | "manager" | "user" | "reader",
  });

  // Charger les utilisateurs
  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedUsers = (data as any[]).map((user: any) => ({
        id: user.id,
        name: user.name || "Sans nom",
        email: user.email || "Pas d'email",
        role: user.role || "user",
        createdAt: user.created_at,
        lastSeen: user.last_seen,
        isOnline: user.last_seen ? (new Date(user.last_seen).getTime() > Date.now() - 5 * 60 * 1000) : false
      }));

      setUsers(formattedUsers);
      setFilteredUsers(formattedUsers);
    } catch (error) {
      console.error("Erreur chargement utilisateurs:", error);
      toast.error("Erreur lors du chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();

    // S'abonner aux changements en temps réel
    const subscription = supabase
      .channel('user_profiles_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'user_profiles' }, 
        () => {
          loadUsers();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Filtrer les utilisateurs
  useEffect(() => {
    let filtered = users;

    if (searchQuery) {
      filtered = filtered.filter(
        (user) =>
          user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filterRole !== "all") {
      filtered = filtered.filter((user) => user.role === filterRole);
    }

    setFilteredUsers(filtered);
  }, [searchQuery, filterRole, users]);

  const handleAddUser = () => {
    setFormData({ name: "", email: "", password: "", role: "user" });
    setAddDialogOpen(true);
  };

  const handleSubmitAdd = async () => {
    if (!formData.name || !formData.email || !formData.password) {
      toast.error("Tous les champs sont requis (nom, email, mot de passe)");
      return;
    }

    if (formData.password.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }

    try {
      setLoading(true);
      console.log("🆕 Création utilisateur via Supabase Auth:", formData.email);
      
      // 1. Créer l'utilisateur via Supabase Auth (avec emailRedirectTo pour éviter confirmation)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            name: formData.name,
            role: formData.role,
          }
        }
      });

      if (authError) {
        console.error("❌ Erreur signUp:", authError);
        throw authError;
      }

      console.log("✅ SignUp réussi, user ID:", authData.user?.id);

      // 2. Attendre un peu pour laisser le trigger s'exécuter
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 3. Si l'utilisateur est créé, forcer la création/mise à jour du profil
      if (authData.user) {
        console.log("📝 Création/MAJ du profil pour:", authData.user.email);
        
        const { error: profileError } = await supabase
          .from('user_profiles')
          .upsert({
            id: authData.user.id,
            email: formData.email,
            name: formData.name,
            role: formData.role,
          } as any);

        if (profileError) {
          console.error("❌ Erreur profil:", profileError);
          // Ne pas throw, le compte auth existe déjà
          toast.warning(`Compte créé mais profil incomplet. Erreur: ${profileError.message}`);
        } else {
          console.log("✅ Profil créé avec succès");
          toast.success(`✅ Utilisateur ${formData.name} créé avec succès !`);
        }
        
        // Réinitialiser le formulaire
        setFormData({
          name: "",
          email: "",
          password: "",
          role: "user",
        });
        
        setAddDialogOpen(false);
        await loadUsers();
      }
    } catch (error: any) {
      console.error("❌ Erreur ajout:", error);
      
      // Message d'erreur plus détaillé
      let errorMessage = "Erreur lors de l'ajout";
      if (error.message) {
        errorMessage = error.message;
      }
      if (error.message?.includes("Database error")) {
        errorMessage = "Erreur de base de données. Exécutez le script SQL fix-trigger-new-user.sql";
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
    });
    setEditDialogOpen(true);
  };

  const handleSubmitEdit = async () => {
    console.log("🚀 DÉBUT handleSubmitEdit");
    console.log("  - selectedUser:", selectedUser);
    console.log("  - formData:", formData);
    
    if (!selectedUser) {
      console.error("❌ selectedUser est null !");
      return;
    }

    if (!formData.name || !formData.email) {
      console.error("❌ Nom ou email manquant !");
      toast.error("Le nom et l'email sont requis");
      return;
    }

    try {
      setLoading(true);
      console.log("💾 Mise à jour utilisateur:");
      console.log("  - ID:", selectedUser.id);
      console.log("  - Nom:", formData.name);
      console.log("  - Email:", formData.email);
      console.log("  - Rôle:", formData.role);
      console.log("  - Objet complet:", {
        id: selectedUser.id,
        name: formData.name,
        email: formData.email,
        role: formData.role
      });

      const { data, error } = await supabase
        .from('user_profiles')
        .update({
          name: formData.name,
          email: formData.email,
          role: formData.role
        } as any)
        .eq('id', selectedUser.id)
        .select(); // Ajout de .select() pour voir le résultat

      if (error) {
        console.error("❌ Erreur Supabase:", error);
        throw error;
      }

      console.log("✅ Mise à jour réussie, données retournées:", data);
      toast.success("Utilisateur mis à jour avec succès");
      setEditDialogOpen(false);
      
      console.log("🔄 Rechargement de la liste des utilisateurs...");
      await loadUsers(); // Recharger la liste
      console.log("✅ Liste rechargée");
    } catch (error: any) {
      console.error("❌ Erreur mise à jour:", error);
      toast.error(error.message || "Erreur lors de la sauvegarde");
    } finally {
      setLoading(false);
      console.log("🏁 FIN handleSubmitEdit");
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${user.name} ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('user_profiles')
        .delete()
        .eq('id', user.id);

      if (error) throw error;

      toast.success("Utilisateur supprimé");
      await loadUsers();
    } catch (error: any) {
      console.error("Erreur suppression:", error);
      toast.error(error.message || "Erreur lors de la suppression");
    }
  };

  const handleViewOrganizations = (user: User) => {
    setSelectedUser(user);
    setOrgsDialogOpen(true);
  };

  const handleCleanupFakeUsers = async () => {
    const confirmed = confirm(
      `🗑️ SUPPRIMER LES UTILISATEURS FICTIFS\n\n` +
        `Cette action va supprimer TOUS les utilisateurs non-admin.\n` +
        `Seul l'administrateur principal sera conservé.\n\n` +
        `⚠️ ACTION IRRÉVERSIBLE !\n\n` +
        `Continuer ?`
    );

    if (!confirmed) return;

    setCleaningUp(true);

    try {
      console.log("🧹 Nettoyage des utilisateurs fictifs...");

      // 🔧 CORRECTION : Suppression directe Supabase
      const { data: fakeUsers, error: fetchError } = await supabase
        .from('user_profiles')
        .select('id, email, role')
        .neq('role', 'admin');

      if (fetchError) throw fetchError;

      if (!fakeUsers || fakeUsers.length === 0) {
        toast.info("Aucun utilisateur non-admin trouvé");
        return;
      }

      // Supprimer les profils
      const { error: deleteError } = await supabase
        .from('user_profiles')
        .delete()
        .in('id', (fakeUsers as any[]).map(u => u.id));

      if (deleteError) throw deleteError;

      console.log("✅ Nettoyage terminé:", fakeUsers.length, "utilisateurs supprimés");

      toast.success(`✅ ${fakeUsers.length} utilisateurs non-admin supprimés !`);

      await loadUsers();
    } catch (error) {
      console.error("❌ Erreur nettoyage:", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors du nettoyage"
      );
    } finally {
      setCleaningUp(false);
    }
  };

  // Debug console
  const handleDebugUsers = async () => {
    try {
      console.log("🔍 ===== DEBUG UTILISATEURS =====");

      // 🔧 CORRECTION : Query directe Supabase
      const { data: users, error } = await supabase
        .from('user_profiles')
        .select('id, name, email, role, last_seen, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;

      console.log(`📋 Total: ${users?.length || 0} utilisateurs`);
      console.table(users);

      users?.forEach((user: any, index: number) => {
        console.log(`\n--- Utilisateur ${index + 1} ---`);
        console.log(`ID: ${user.id}`);
        console.log(`Nom: ${user.name}`);
        console.log(`Email: ${user.email}`);
        console.log(`Rôle: ${user.role}`);
        console.log(`Dernière activité: ${user.last_seen}`);
      });

      toast.success(`${users?.length || 0} utilisateurs affichés dans la console`);
    } catch (error) {
      console.error("❌ Erreur debug:", error);
      toast.error("Erreur lors du debug");
    }
  };

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Utilisateurs</h2>
          <p className="text-muted-foreground">
            Gérez les utilisateurs et leurs permissions
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddUser}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un utilisateur
          </Button>
        </div>
      </div>

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom ou email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={filterRole} onValueChange={setFilterRole}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filtrer par rôle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les rôles</SelectItem>
              <SelectItem value="admin">Administrateur</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="user">Utilisateur</SelectItem>
              <SelectItem value="reader">Lecteur</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Liste des utilisateurs */}
      <div className="grid gap-4">
        <AnimatePresence>
          {filteredUsers.map((user, index) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card3D>
                <Card className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="h-6 w-6 text-primary" />
                        </div>
                        {user.isOnline && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold">{user.name}</h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <Mail className="h-3 w-3" />
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                        <Shield className="mr-1 h-3 w-3" />
                        {user.role === 'admin' ? 'Admin' : user.role === 'manager' ? 'Manager' : user.role === 'reader' ? 'Lecteur' : 'Utilisateur'}
                      </Badge>

                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewOrganizations(user)}
                        >
                          <Building2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditUser(user)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(user)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              </Card3D>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Aucun utilisateur trouvé</p>
        </div>
      )}

      {/* Dialog Ajouter */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un utilisateur</DialogTitle>
            <DialogDescription>
              Créer un nouveau compte utilisateur
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-cyan-300 font-semibold">Nom complet</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Jean Dupont"
                className="capitalize-names bg-slate-800/90 border-cyan-500/30 text-white h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-cyan-300 font-semibold">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="jean.dupont@example.com"
                className="bg-slate-800/90 border-cyan-500/30 text-white h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-orange-300 font-semibold">Mot de passe ⚠️</Label>
              <Input
                id="password"
                type="password"
                value={formData.password || ''}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Min. 8 caractères"
                className="bg-slate-800/90 border-2 border-orange-500/40 text-white h-11 focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-xs text-orange-300/70 italic">
                💡 Le mot de passe doit contenir au moins 8 caractères
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role" className="text-cyan-300 font-semibold">Rôle</Label>
              <Select value={formData.role} onValueChange={(value: any) => setFormData({ ...formData, role: value })}>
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
                  {isCurrentUserAdmin && (
                    <SelectItem value="admin" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-purple-500 text-purple-300 bg-purple-900/50">Administrateur</Badge>
                        <span className="text-xs text-gray-400">Tous les droits</span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {!isCurrentUserAdmin && (
                <p className="text-xs text-muted-foreground italic">
                  ℹ️ Seul un administrateur peut attribuer le rôle Administrateur
                </p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleSubmitAdd} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Ajouter
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifier */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="glass-card sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCog className="h-5 w-5 text-primary" />
              Modifier l'utilisateur
            </DialogTitle>
            <DialogDescription>
              Modifiez les permissions et informations de profil.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-name">Nom complet</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="capitalize-names"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-role" className="text-cyan-300 font-semibold">Rôle système</Label>
              
              <Select
                key={`role-${selectedUser?.id}`}
                value={formData.role}
                onValueChange={(value: any) => {
                  console.log("🔄 Changement de rôle demandé:", value);
                  console.log("📝 FormData avant:", formData);
                  setFormData({ ...formData, role: value });
                  console.log("✅ FormData après:", { ...formData, role: value });
                }}
              >
                <SelectTrigger 
                  id="edit-role"
                  className="bg-slate-800/90 border-2 border-cyan-500/30 text-white hover:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500 h-11"
                  disabled={!canEditUserRole(selectedUser?.id || '')}
                >
                  <SelectValue placeholder="Sélectionner un rôle" />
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
                  {isCurrentUserAdmin && (
                    <SelectItem value="admin" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-purple-500 text-purple-300 bg-purple-900/50">Administrateur</Badge>
                        <span className="text-xs text-gray-400">Tous les droits</span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              
              {/* Select Shadcn original (commenté pour test) 
              <Select
                key={`role-${selectedUser?.id}`}
                value={formData.role}
                onValueChange={(value: any) => {
                  console.log("🔄 Changement de rôle demandé:", value);
                  console.log("📝 FormData avant:", formData);
                  setFormData({ ...formData, role: value });
                  console.log("✅ FormData après:", { ...formData, role: value });
                }}
              >
                <SelectTrigger 
                  id="edit-role"
                  className="cursor-pointer"
                  disabled={!canEditUserRole(selectedUser?.id || '')}
                >
                  <SelectValue placeholder="Sélectionner un rôle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reader">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Lecteur</Badge>
                      <span className="text-xs text-muted-foreground">Lecture seule</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="user">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Utilisateur</Badge>
                      <span className="text-xs text-muted-foreground">Accès standard</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="manager">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Manager</Badge>
                      <span className="text-xs text-muted-foreground">Gestion d'équipe</span>
                    </div>
                  </SelectItem>
                  {isCurrentUserAdmin && (
                    <SelectItem value="admin">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="border-purple-500 text-purple-300">Administrateur</Badge>
                        <span className="text-xs text-muted-foreground">Tous les droits</span>
                      </div>
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              */}
              
              {/* Messages d'information */}
              {selectedUser?.id === currentUserId && (
                <div className="flex items-center gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs text-yellow-500">
                  <AlertTriangle className="h-3 w-3" />
                  Vous ne pouvez pas modifier votre propre rôle
                </div>
              )}
              {!isCurrentUserAdmin && selectedUser?.id !== currentUserId && (
                <p className="text-xs text-muted-foreground italic">
                  ℹ️ Seul un administrateur peut attribuer le rôle Administrateur
                </p>
              )}
              
              {/* Debug info */}
              <div className="space-y-1">
                <p className="text-xs text-blue-400 font-mono">
                  Debug: Rôle actuel = {formData.role}
                </p>
                <p className="text-xs font-mono">
                  <span className={isCurrentUserAdmin ? "text-green-400" : "text-red-400"}>
                    Vous êtes : {currentUserRole} {isCurrentUserAdmin ? "✅ ADMIN" : "❌ PAS ADMIN"}
                  </span>
                </p>
                <p className="text-xs text-purple-400 font-mono">
                  Peut modifier : {canEditUserRole(selectedUser?.id || '') ? "OUI ✅" : "NON ❌"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={() => {
                console.log("=".repeat(60));
                console.log("🔘 BOUTON ENREGISTRER CLIQUÉ !");
                console.log("  - selectedUser:", selectedUser);
                console.log("  - formData:", formData);
                console.log("  - Appel de handleSubmitEdit...");
                console.log("=".repeat(60));
                handleSubmitEdit();
              }} 
              className="flex-1"
            >
              <Save className="mr-2 h-4 w-4" />
              Enregistrer
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                console.log("❌ Bouton Annuler cliqué");
                setEditDialogOpen(false);
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Annuler
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Gérer les organisations */}
      <Dialog open={orgsDialogOpen} onOpenChange={setOrgsDialogOpen}>
        <DialogContent className="max-w-4xl min-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Organisations de {selectedUser?.name}</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <UserOrganizationsManager 
              userId={selectedUser.id} 
              userName={selectedUser.name}
              open={orgsDialogOpen}
              onClose={() => setOrgsDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
