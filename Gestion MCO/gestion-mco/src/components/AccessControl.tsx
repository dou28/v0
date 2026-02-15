import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  Shield,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Key,
  Users,
  Settings,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Switch } from "./ui/switch";
import { Separator } from "./ui/separator";

// Permissions disponibles dans le système
type Permission =
  | "view_dashboard"
  | "view_vehicles"
  | "edit_vehicles"
  | "delete_vehicles"
  | "view_drivers"
  | "edit_drivers"
  | "delete_drivers"
  | "view_documents"
  | "edit_documents"
  | "delete_documents"
  | "view_statistics"
  | "view_planning"
  | "edit_planning"
  | "view_maintenance"
  | "edit_maintenance"
  | "view_invoicing"
  | "edit_invoicing"
  | "view_users"
  | "edit_users"
  | "delete_users"
  | "view_organizations"
  | "edit_organizations"
  | "delete_organizations"
  | "view_history"
  | "manage_access";

interface RolePermissions {
  role: "admin" | "manager" | "user";
  label: string;
  description: string;
  permissions: Permission[];
  color: string;
}

const DEFAULT_PERMISSIONS: RolePermissions[] = [
  {
    role: "admin",
    label: "Administrateur",
    description: "Accès complet à toutes les fonctionnalités",
    color: "from-red-500 to-red-600",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "edit_vehicles",
      "delete_vehicles",
      "view_drivers",
      "edit_drivers",
      "delete_drivers",
      "view_documents",
      "edit_documents",
      "delete_documents",
      "view_statistics",
      "view_planning",
      "edit_planning",
      "view_maintenance",
      "edit_maintenance",
      "view_invoicing",
      "edit_invoicing",
      "view_users",
      "edit_users",
      "delete_users",
      "view_organizations",
      "edit_organizations",
      "delete_organizations",
      "view_history",
      "manage_access",
    ],
  },
  {
    role: "manager",
    label: "Manager",
    description: "Gestion opérationnelle sans accès admin",
    color: "from-blue-500 to-blue-600",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "edit_vehicles",
      "view_drivers",
      "edit_drivers",
      "view_documents",
      "edit_documents",
      "view_statistics",
      "view_planning",
      "edit_planning",
      "view_maintenance",
      "edit_maintenance",
      "view_invoicing",
      "edit_invoicing",
      "view_users",
    ],
  },
  {
    role: "user",
    label: "Utilisateur",
    description: "Consultation uniquement",
    color: "from-green-500 to-green-600",
    permissions: [
      "view_dashboard",
      "view_vehicles",
      "view_drivers",
      "view_documents",
      "view_statistics",
      "view_planning",
    ],
  },
];

const PERMISSION_LABELS: Record<Permission, { label: string; category: string }> = {
  view_dashboard: { label: "Voir le tableau de bord", category: "Dashboard" },
  view_vehicles: { label: "Voir les véhicules", category: "Véhicules" },
  edit_vehicles: { label: "Modifier les véhicules", category: "Véhicules" },
  delete_vehicles: { label: "Supprimer les véhicules", category: "Véhicules" },
  view_drivers: { label: "Voir les chauffeurs", category: "Chauffeurs" },
  edit_drivers: { label: "Modifier les chauffeurs", category: "Chauffeurs" },
  delete_drivers: { label: "Supprimer les chauffeurs", category: "Chauffeurs" },
  view_documents: { label: "Voir les documents", category: "Documents" },
  edit_documents: { label: "Modifier les documents", category: "Documents" },
  delete_documents: { label: "Supprimer les documents", category: "Documents" },
  view_statistics: { label: "Voir les statistiques", category: "Statistiques" },
  view_planning: { label: "Voir le planning", category: "Planning" },
  edit_planning: { label: "Modifier le planning", category: "Planning" },
  view_maintenance: { label: "Voir la maintenance", category: "Maintenance" },
  edit_maintenance: { label: "Modifier la maintenance", category: "Maintenance" },
  view_invoicing: { label: "Voir la facturation", category: "Facturation" },
  edit_invoicing: { label: "Modifier la facturation", category: "Facturation" },
  view_users: { label: "Voir les utilisateurs", category: "Utilisateurs" },
  edit_users: { label: "Modifier les utilisateurs", category: "Utilisateurs" },
  delete_users: { label: "Supprimer les utilisateurs", category: "Utilisateurs" },
  view_organizations: { label: "Voir les organisations", category: "Organisations" },
  edit_organizations: { label: "Modifier les organisations", category: "Organisations" },
  delete_organizations: { label: "Supprimer les organisations", category: "Organisations" },
  view_history: { label: "Voir l'historique", category: "Historique" },
  manage_access: { label: "Gérer les accès", category: "Administration" },
};

export function AccessControl() {
  const [rolePermissions, setRolePermissions] = useState<RolePermissions[]>(DEFAULT_PERMISSIONS);
  const [selectedRole, setSelectedRole] = useState<RolePermissions | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [tempPermissions, setTempPermissions] = useState<Permission[]>([]);

  // Charger les permissions depuis le localStorage
  useEffect(() => {
    const saved = localStorage.getItem("role_permissions");
    if (saved) {
      try {
        setRolePermissions(JSON.parse(saved));
      } catch (error) {
        console.error("Erreur chargement permissions:", error);
      }
    }
  }, []);

  // Sauvegarder les permissions dans le localStorage
  const savePermissions = () => {
    localStorage.setItem("role_permissions", JSON.stringify(rolePermissions));
    toast.success("Permissions sauvegardées avec succès !");
  };

  // Éditer un rôle
  const handleEdit = (role: RolePermissions) => {
    setSelectedRole(role);
    setTempPermissions([...role.permissions]);
    setEditDialogOpen(true);
  };

  // Basculer une permission
  const togglePermission = (permission: Permission) => {
    if (tempPermissions.includes(permission)) {
      setTempPermissions(tempPermissions.filter((p) => p !== permission));
    } else {
      setTempPermissions([...tempPermissions, permission]);
    }
  };

  // Sauvegarder les modifications
  const handleSave = () => {
    if (!selectedRole) return;

    const updated = rolePermissions.map((r) =>
      r.role === selectedRole.role ? { ...r, permissions: tempPermissions } : r
    );

    setRolePermissions(updated);
    localStorage.setItem("role_permissions", JSON.stringify(updated));
    setEditDialogOpen(false);
    toast.success(`Permissions de ${selectedRole.label} mises à jour !`);
  };

  // Réinitialiser aux valeurs par défaut
  const handleReset = () => {
    const confirmed = confirm(
      "⚠️ RÉINITIALISER LES PERMISSIONS ?\n\n" +
        "Toutes les personnalisations seront perdues.\n" +
        "Les permissions par défaut seront restaurées.\n\n" +
        "Cette action est IRRÉVERSIBLE !"
    );

    if (!confirmed) return;

    setRolePermissions(DEFAULT_PERMISSIONS);
    localStorage.setItem("role_permissions", JSON.stringify(DEFAULT_PERMISSIONS));
    toast.success("Permissions réinitialisées aux valeurs par défaut !");
  };

  // Grouper les permissions par catégorie
  const groupedPermissions = Object.entries(PERMISSION_LABELS).reduce(
    (acc, [perm, data]) => {
      if (!acc[data.category]) {
        acc[data.category] = [];
      }
      acc[data.category].push({ permission: perm as Permission, label: data.label });
      return acc;
    },
    {} as Record<string, Array<{ permission: Permission; label: string }>>
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <Shield className="h-3 w-3 mr-1" />
            Admin
          </Badge>
        );
      case "manager":
        return (
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            <Key className="h-3 w-3 mr-1" />
            Manager
          </Badge>
        );
      case "user":
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <Users className="h-3 w-3 mr-1" />
            Utilisateur
          </Badge>
        );
      default:
        return <Badge>{role}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Gestion des accès
          </h2>
          <p className="text-muted-foreground">
            Configurez les permissions pour chaque rôle utilisateur
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleReset} variant="outline" className="shadow-3d">
            <AlertTriangle className="mr-2 h-4 w-4" />
            Réinitialiser
          </Button>
          <Button onClick={savePermissions} className="shadow-3d-strong">
            <Save className="mr-2 h-4 w-4" />
            Sauvegarder
          </Button>
        </div>
      </div>

      {/* Avertissement */}
      <Card className="p-4 glass-card border-yellow-500/30 bg-yellow-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Attention - Zone sensible</p>
            <p className="text-xs text-muted-foreground">
              Les modifications des permissions affectent immédiatement tous les
              utilisateurs du rôle concerné. Soyez prudent avec les permissions
              critiques (suppression, gestion des accès).
            </p>
          </div>
        </div>
      </Card>

      {/* Grille des rôles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {rolePermissions.map((role, index) => (
          <motion.div
            key={role.role}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card3D className="glass-card h-full">
              <Card className="p-6 h-full flex flex-col">
                {/* En-tête du rôle */}
                <div className="space-y-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-12 w-12 rounded-xl bg-gradient-to-br ${role.color} flex items-center justify-center`}
                    >
                      {role.role === "admin" ? (
                        <Shield className="h-6 w-6 text-white" />
                      ) : role.role === "manager" ? (
                        <Key className="h-6 w-6 text-white" />
                      ) : (
                        <Users className="h-6 w-6 text-white" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{role.label}</h3>
                      {getRoleBadge(role.role)}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                </div>

                {/* Statistiques des permissions */}
                <div className="space-y-3 mb-6 flex-1">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                      <span className="text-sm">Permissions actives</span>
                    </div>
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                      {role.permissions.length}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/50">
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-400" />
                      <span className="text-sm">Permissions refusées</span>
                    </div>
                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                      {Object.keys(PERMISSION_LABELS).length - role.permissions.length}
                    </Badge>
                  </div>

                  {/* Aperçu des catégories */}
                  <div className="pt-2">
                    <p className="text-xs text-muted-foreground mb-2">
                      Catégories autorisées :
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {[
                        ...new Set(
                          role.permissions.map((p) => PERMISSION_LABELS[p].category)
                        ),
                      ]
                        .slice(0, 4)
                        .map((cat) => (
                          <Badge
                            key={cat}
                            variant="outline"
                            className="text-xs py-0 px-2"
                          >
                            {cat}
                          </Badge>
                        ))}
                      {[
                        ...new Set(
                          role.permissions.map((p) => PERMISSION_LABELS[p].category)
                        ),
                      ].length > 4 && (
                        <Badge variant="outline" className="text-xs py-0 px-2">
                          +
                          {[
                            ...new Set(
                              role.permissions.map(
                                (p) => PERMISSION_LABELS[p].category
                              )
                            ),
                          ].length - 4}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bouton d'édition */}
                <Button
                  onClick={() => handleEdit(role)}
                  className="w-full shadow-3d-strong"
                  variant={role.role === "admin" ? "default" : "outline"}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Configurer les permissions
                </Button>
              </Card>
            </Card3D>
          </motion.div>
        ))}
      </div>

      {/* Dialog d'édition */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="glass-card max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Permissions : {selectedRole?.label}
            </DialogTitle>
            <DialogDescription>
              Cochez les permissions que vous souhaitez accorder à ce rôle
            </DialogDescription>
          </DialogHeader>

          {selectedRole && (
            <div className="space-y-6">
              {/* Statistiques */}
              <div className="flex gap-4">
                <Card className="flex-1 p-4 bg-green-500/5 border-green-500/20">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-400" />
                    <div>
                      <p className="text-sm text-muted-foreground">Activées</p>
                      <p className="text-2xl font-bold">{tempPermissions.length}</p>
                    </div>
                  </div>
                </Card>

                <Card className="flex-1 p-4 bg-red-500/5 border-red-500/20">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-red-400" />
                    <div>
                      <p className="text-sm text-muted-foreground">Refusées</p>
                      <p className="text-2xl font-bold">
                        {Object.keys(PERMISSION_LABELS).length -
                          tempPermissions.length}
                      </p>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Permissions par catégorie */}
              <div className="space-y-4">
                {Object.entries(groupedPermissions).map(([category, perms]) => (
                  <Card key={category} className="p-4 bg-accent/30">
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      {category}
                    </h4>
                    <div className="space-y-2">
                      {perms.map(({ permission, label }) => (
                        <div
                          key={permission}
                          className="flex items-center justify-between p-2 rounded-lg hover:bg-accent/50 transition-colors"
                        >
                          <Label
                            htmlFor={permission}
                            className="cursor-pointer flex-1"
                          >
                            {label}
                          </Label>
                          <Switch
                            id={permission}
                            checked={tempPermissions.includes(permission)}
                            onCheckedChange={() => togglePermission(permission)}
                          />
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button onClick={handleSave} className="flex-1">
                  <Save className="mr-2 h-4 w-4" />
                  Enregistrer les modifications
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
          )}
        </DialogContent>
      </Dialog>

      {/* Guide d'utilisation */}
      <Card className="p-6 glass-card">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Eye className="h-5 w-5" />
          Guide d'utilisation
        </h3>
        <div className="space-y-3 text-sm">
          <div className="flex items-start gap-2">
            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 mt-0.5">
              1
            </Badge>
            <p>
              <strong>Administrateur :</strong> Accès complet au système. Peut
              gérer les utilisateurs, les organisations et toutes les données.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 mt-0.5">
              2
            </Badge>
            <p>
              <strong>Manager :</strong> Gestion opérationnelle sans accès aux
              fonctions critiques (suppression utilisateurs, gestion des accès).
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 mt-0.5">
              3
            </Badge>
            <p>
              <strong>Utilisateur :</strong> Consultation uniquement. Peut voir
              les données mais ne peut pas les modifier.
            </p>
          </div>
          <Separator className="my-3" />
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
            <p className="text-muted-foreground">
              Les modifications prennent effet immédiatement. Testez vos
              configurations en créant un utilisateur de test avec le rôle
              modifié.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
