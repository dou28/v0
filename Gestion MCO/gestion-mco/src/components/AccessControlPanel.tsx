import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { 
  Shield, 
  Lock, 
  Unlock, 
  Users, 
  Eye,
  Settings,
  Plus,
  Trash2,
  Edit2,
  Search
} from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card3D } from "./Card3D";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Switch } from "./ui/switch";

interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
  enabled: boolean;
}

interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: string[];
  color: string;
}

interface AccessControlPanelProps {
  companyId: string;
  companyName: string;
}

export function AccessControlPanel({ companyId, companyName }: AccessControlPanelProps) {
  const [activeView, setActiveView] = useState<"roles" | "permissions">("roles");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  
  // State for new role creation
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("blue");

  // ✅ Données réelles depuis Supabase (chargées dans useEffect)
  const [roles, setRoles] = useState<Role[]>([]);

  // ✅ Permissions réelles (à connecter à Supabase si besoin)
  const [permissions] = useState<Permission[]>([]);

  // Charger les rôles depuis Supabase
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        // Récupérer l'org ID de l'utilisateur courant
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: memberData } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', user.id)
          .maybeSingle();
        
        if (!memberData) {
          console.warn("Aucune organisation trouvée pour l'utilisateur");
          return;
        }
        
        const orgId = (memberData as any).organization_id;

        let query = supabase.from('roles').select('*').order('name');
        
        if (orgId) {
          query = query.eq('organization_id', orgId);
        }

        const { data, error } = await query;
        
        if (error) {
           // Si erreur 42P01 (table n'existe pas), on ignore
           if (error.code !== '42P01') throw error;
           return;
        }
        
        if (data && data.length > 0) {
          setRoles(data.map((r: any) => ({
            id: r.id,
            name: r.name,
            description: r.description,
            userCount: 0, 
            permissions: r.permissions || [], 
            color: r.color || "from-blue-500 to-blue-600"
          })));
        }
      } catch (error) {
        console.error("Erreur chargement rôles:", error);
      }
    };
    fetchRoles();
  }, []);

  const handleCreateRole = async () => {
    if (!newRoleName.trim()) {
      toast.error("Le nom du rôle est requis");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: memberData } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', user?.id)
          .maybeSingle();

      if (!memberData) {
        console.warn("Aucune organisation trouvée pour créer le rôle");
        toast.error("Vous devez être membre d'une organisation pour créer un rôle");
        return;
      }

      const newRole = {
        name: newRoleName,
        description: newRoleDesc || "Nouveau rôle",
        color: `from-${newRoleColor}-500 to-${newRoleColor}-600`,
        permissions: [],
        organization_id: (memberData as any).organization_id
      } as any;

      const { data, error } = await supabase
        .from('roles')
        .insert(newRole)
        .select()
        .single();

      if (error) throw error;

      setRoles([...roles, { ...(data as any), userCount: 0 }]);
      toast.success(`Rôle "${newRoleName}" créé avec succès`);
      
      // Reset form
      setNewRoleName("");
      setNewRoleDesc("");
      setNewRoleColor("blue");
      setShowCreateRole(false);
    } catch (error: any) {
      console.error("Erreur création rôle:", error);
      toast.error("Erreur lors de la création: " + error.message);
    }
  };

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    toast.info(`Édition du rôle: ${role.name}`);
  };

  const handleDeleteRole = (roleId: string) => {
    setRoles(roles.filter(r => r.id !== roleId));
    toast.success("Rôle supprimé");
  };

  const filteredRoles = roles.filter(role => 
    role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    role.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedPermissions = permissions.reduce((acc, perm) => {
    if (!acc[perm.category]) {
      acc[perm.category] = [];
    }
    acc[perm.category].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="space-y-6">
      {/* En-tête avec recherche */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher un rôle..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 shadow-3d-soft"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant={activeView === "roles" ? "default" : "outline"}
            onClick={() => setActiveView("roles")}
            className="shadow-3d-soft"
          >
            <Shield className="mr-2 h-4 w-4" />
            Rôles
          </Button>
          <Button
            variant={activeView === "permissions" ? "default" : "outline"}
            onClick={() => setActiveView("permissions")}
            className="shadow-3d-soft"
          >
            <Lock className="mr-2 h-4 w-4" />
            Permissions
          </Button>
        </div>

        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            onClick={() => setShowCreateRole(true)}
            className="shadow-3d-strong glow-effect-primary"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nouveau rôle
          </Button>
        </motion.div>
      </div>

      {/* Vue des rôles */}
      {activeView === "roles" && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredRoles.map((role, index) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card3D glowEffect>
                <Card className="shadow-3d-floating hover:glow-effect-primary transition-all group">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 bg-gradient-to-br ${role.color} rounded-lg shadow-3d-soft`}>
                          <Shield className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{role.name}</CardTitle>
                          <CardDescription className="text-xs">
                            {role.userCount} utilisateurs
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleEditRole(role)}
                          className="p-1.5 rounded-md hover:bg-accent"
                        >
                          <Edit2 className="h-4 w-4" />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleDeleteRole(role.id)}
                          className="p-1.5 rounded-md hover:bg-accent text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </motion.button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {role.description}
                    </p>
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Permissions:</p>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 3).map((perm) => (
                          <Badge 
                            key={perm} 
                            variant="outline" 
                            className="text-xs shadow-3d-soft"
                          >
                            {perm}
                          </Badge>
                        ))}
                        {role.permissions.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{role.permissions.length - 3}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Card3D>
            </motion.div>
          ))}
        </div>
      )}

      {/* Vue des permissions */}
      {activeView === "permissions" && (
        <div className="space-y-6">
          {Object.entries(groupedPermissions).map(([category, perms], catIndex) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIndex * 0.1 }}
            >
              <Card3D>
                <Card className="shadow-3d-soft">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lock className="h-5 w-5" />
                      {category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {perms.map((perm, permIndex) => (
                        <motion.div
                          key={perm.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: permIndex * 0.05 }}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                        >
                          <div className="flex-1">
                            <p className="font-medium text-sm">{perm.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {perm.description}
                            </p>
                          </div>
                          <Switch
                            checked={perm.enabled}
                            onCheckedChange={(checked) => {
                              toast.success(`Permission ${checked ? 'activée' : 'désactivée'}`);
                            }}
                          />
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </Card3D>
            </motion.div>
          ))}
        </div>
      )}

      {/* Dialog Créer un rôle */}
      <Dialog open={showCreateRole} onOpenChange={setShowCreateRole}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Créer un nouveau rôle</DialogTitle>
            <DialogDescription>
              Définissez les propriétés et permissions du nouveau rôle
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nom du rôle</Label>
              <Input 
                placeholder="Ex: Superviseur" 
                className="shadow-3d-soft" 
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input 
                placeholder="Description du rôle" 
                className="shadow-3d-soft"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Couleur</Label>
              <Select value={newRoleColor} onValueChange={setNewRoleColor}>
                <SelectTrigger className="shadow-3d-soft">
                  <SelectValue placeholder="Choisir une couleur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="red">Rouge</SelectItem>
                  <SelectItem value="blue">Bleu</SelectItem>
                  <SelectItem value="green">Vert</SelectItem>
                  <SelectItem value="purple">Violet</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateRole(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateRole} className="shadow-3d-strong">
              Créer le rôle
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
