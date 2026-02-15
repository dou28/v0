import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";
import {
  Shield,
  Eye,
  Edit,
  X,
  Save,
  AlertCircle,
  Users,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user";
}

interface AccessPermission {
  userId: string;
  permission: "editor" | "viewer" | "none";
}

interface AccessManagerProps {
  currentUserId?: string;
  currentUserRole?: "admin" | "manager" | "user";
  creatorId?: string;
}

const users: User[] = [
  {
    id: "1",
    name: "Duncan Cordier",
    email: "duncan.cordier1@gmail.com",
    role: "admin",
  },
  {
    id: "2",
    name: "Sophie Martin",
    email: "sophie.martin@example.com",
    role: "manager",
  },
  {
    id: "3",
    name: "Thomas Dubois",
    email: "thomas.dubois@example.com",
    role: "user",
  },
  {
    id: "4",
    name: "Marie Lefebvre",
    email: "marie.lefebvre@example.com",
    role: "user",
  },
  {
    id: "5",
    name: "Jean Dupont",
    email: "jean.dupont@example.com",
    role: "user",
  },
];

const permissionLabels = {
  editor: "Éditeur",
  viewer: "Lecteur",
  none: "Aucun accès",
};

const permissionColors = {
  editor: "bg-green-500/10 text-green-600 border-green-500/20",
  viewer: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  none: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const permissionIcons = {
  editor: Edit,
  viewer: Eye,
  none: X,
};

export function AccessManager({
  currentUserId = "1",
  currentUserRole = "admin",
  creatorId = "1",
}: AccessManagerProps) {
  const [permissions, setPermissions] = useState<AccessPermission[]>([
    { userId: "1", permission: "editor" },
    { userId: "2", permission: "editor" },
    { userId: "3", permission: "viewer" },
    { userId: "4", permission: "none" },
    { userId: "5", permission: "viewer" },
  ]);

  const [showAccessDialog, setShowAccessDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedPermission, setSelectedPermission] = useState<"editor" | "viewer" | "none">("viewer");

  // Vérifier si l'utilisateur actuel peut gérer les accès
  const canManageAccess = currentUserId === creatorId || currentUserRole === "admin";

  const getUserPermission = (userId: string): "editor" | "viewer" | "none" => {
    const perm = permissions.find((p) => p.userId === userId);
    return perm?.permission || "none";
  };

  const handleUpdatePermission = (userId: string, permission: "editor" | "viewer" | "none") => {
    if (!canManageAccess) {
      toast.error("Vous n'avez pas les droits pour modifier les accès");
      return;
    }

    const user = users.find((u) => u.id === userId);
    setPermissions((prev) => {
      const existing = prev.find((p) => p.userId === userId);
      if (existing) {
        return prev.map((p) =>
          p.userId === userId ? { ...p, permission } : p
        );
      } else {
        return [...prev, { userId, permission }];
      }
    });
    toast.success(`Accès de ${user?.name} modifié en ${permissionLabels[permission]}`);
  };

  const handleAddAccess = () => {
    if (!selectedUser) {
      toast.error("Veuillez sélectionner un utilisateur");
      return;
    }

    handleUpdatePermission(selectedUser, selectedPermission);
    setShowAccessDialog(false);
    setSelectedUser("");
    setSelectedPermission("viewer");
  };

  const getPermissionStats = () => {
    const editors = permissions.filter((p) => p.permission === "editor").length;
    const viewers = permissions.filter((p) => p.permission === "viewer").length;
    const noAccess = users.length - editors - viewers;
    return { editors, viewers, noAccess };
  };

  const stats = getPermissionStats();

  if (!canManageAccess) {
    return (
      <Card className="p-12 text-center border-2 border-orange-500/20">
        <Shield className="h-16 w-16 mx-auto mb-4 text-orange-600" />
        <h3 className="text-xl mb-2">Accès restreint</h3>
        <p className="text-muted-foreground">
          Seul le créateur ou un administrateur peut gérer les accès.
        </p>
        <Badge className="mt-4 bg-orange-500/10 text-orange-600 border-orange-500/20 border">
          <AlertCircle className="h-3 w-3 mr-1" />
          Permission refusée
        </Badge>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des accès</h2>
          <p className="text-muted-foreground">
            Contrôlez qui peut voir et modifier vos données
          </p>
        </div>
        <Button onClick={() => setShowAccessDialog(true)} className="shadow-3d-strong">
          <Shield className="mr-2 h-4 w-4" />
          Ajouter un accès
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-3d-strong">
                <Edit className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Éditeurs</p>
                <p className="text-2xl">{stats.editors}</p>
              </div>
            </div>
          </Card>
        </Card3D>

        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-3d-strong">
                <Eye className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Lecteurs</p>
                <p className="text-2xl">{stats.viewers}</p>
              </div>
            </div>
          </Card>
        </Card3D>

        <Card3D>
          <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl shadow-3d-strong">
                <X className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Aucun accès</p>
                <p className="text-2xl">{stats.noAccess}</p>
              </div>
            </div>
          </Card>
        </Card3D>
      </div>

      {/* Info Card */}
      <Card className="p-4 bg-blue-500/10 border-blue-500/20">
        <div className="flex gap-3">
          <Shield className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-600">Niveaux d'accès</p>
            <ul className="text-sm text-blue-600/80 mt-2 space-y-1">
              <li>• <strong>Éditeur</strong> : Peut voir et modifier toutes les données</li>
              <li>• <strong>Lecteur</strong> : Peut uniquement consulter les données (lecture seule)</li>
              <li>• <strong>Aucun accès</strong> : Ne peut pas accéder aux données</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Users Access List */}
      <div className="space-y-3">
        <h3 className="text-xl">Liste des utilisateurs</h3>
        <AnimatePresence>
          {users.map((user, index) => {
            const permission = getUserPermission(user.id);
            const PermissionIcon = permissionIcons[permission];
            const isCreator = user.id === creatorId;

            return (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card3D>
                  <Card className="p-4 shadow-3d-strong border-2 glass-morphism">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white shadow-3d-strong text-sm">
                          {user.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{user.name}</p>
                            {isCreator && (
                              <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 border text-xs">
                                Créateur
                              </Badge>
                            )}
                            <Badge className={`${permissionColors[permission]} border text-xs`}>
                              <PermissionIcon className="h-3 w-3 mr-1" />
                              {permissionLabels[permission]}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Select
                          value={permission}
                          onValueChange={(value: "editor" | "viewer" | "none") =>
                            handleUpdatePermission(user.id, value)
                          }
                          disabled={isCreator}
                        >
                          <SelectTrigger className="w-[160px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="editor">
                              <div className="flex items-center gap-2">
                                <Edit className="h-3 w-3" />
                                Éditeur
                              </div>
                            </SelectItem>
                            <SelectItem value="viewer">
                              <div className="flex items-center gap-2">
                                <Eye className="h-3 w-3" />
                                Lecteur
                              </div>
                            </SelectItem>
                            <SelectItem value="none">
                              <div className="flex items-center gap-2">
                                <X className="h-3 w-3" />
                                Aucun accès
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </Card>
                </Card3D>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add Access Dialog */}
      <AnimatePresence>
        {showAccessDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowAccessDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md"
            >
              <Card className="p-6 shadow-3d-strong border-2">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl">Ajouter un accès</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowAccessDialog(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="user">
                      Utilisateur <span className="text-red-500">*</span>
                    </Label>
                    <Select value={selectedUser} onValueChange={setSelectedUser}>
                      <SelectTrigger id="user">
                        <SelectValue placeholder="Sélectionner un utilisateur" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            <div className="flex items-center gap-2">
                              <Users className="h-3 w-3" />
                              {user.name} ({user.email})
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="permission">
                      Niveau d'accès <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={selectedPermission}
                      onValueChange={(value: "editor" | "viewer" | "none") =>
                        setSelectedPermission(value)
                      }
                    >
                      <SelectTrigger id="permission">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">
                          <div className="flex items-center gap-2">
                            <Edit className="h-4 w-4 text-green-600" />
                            <div>
                              <p>Éditeur</p>
                              <p className="text-xs text-muted-foreground">
                                Peut voir et modifier
                              </p>
                            </div>
                          </div>
                        </SelectItem>
                        <SelectItem value="viewer">
                          <div className="flex items-center gap-2">
                            <Eye className="h-4 w-4 text-blue-600" />
                            <div>
                              <p>Lecteur</p>
                              <p className="text-xs text-muted-foreground">
                                Lecture seule
                              </p>
                            </div>
                          </div>
                        </SelectItem>
                        <SelectItem value="none">
                          <div className="flex items-center gap-2">
                            <X className="h-4 w-4 text-gray-600" />
                            <div>
                              <p>Aucun accès</p>
                              <p className="text-xs text-muted-foreground">
                                Pas d'accès
                              </p>
                            </div>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => setShowAccessDialog(false)}
                  >
                    Annuler
                  </Button>
                  <Button onClick={handleAddAccess} className="shadow-3d-strong">
                    <Check className="mr-2 h-4 w-4" />
                    Appliquer
                  </Button>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
