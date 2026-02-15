import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { 
  User, 
  Shield, 
  Eye, 
  Edit, 
  Ban, 
  Check,
  Crown,
  Users as UsersIcon
} from "lucide-react";
import { toast } from "sonner";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "user";
  companyAccess: {
    [companyId: string]: "editor" | "viewer" | "none";
  };
  avatar?: string;
}

interface CompanyAccessDialogProps {
  open: boolean;
  onClose: () => void;
  companyId: string;
  companyName: string;
}

const users: User[] = [
  {
    id: "1",
    name: "Duncan Cordier",
    email: "duncan@example.com",
    role: "admin",
    companyAccess: {
      "1": "editor",
      "2": "viewer",
      "3": "editor",
      "4": "editor",
    },
  },
  {
    id: "2",
    name: "Sophie Martin",
    email: "sophie@example.com",
    role: "manager",
    companyAccess: {
      "1": "editor",
      "2": "none",
      "3": "viewer",
      "4": "none",
    },
  },
  {
    id: "3",
    name: "Thomas Dupont",
    email: "thomas@example.com",
    role: "user",
    companyAccess: {
      "1": "viewer",
      "2": "viewer",
      "3": "none",
      "4": "viewer",
    },
  },
  {
    id: "4",
    name: "Marie Laurent",
    email: "marie@example.com",
    role: "user",
    companyAccess: {
      "1": "none",
      "2": "editor",
      "3": "viewer",
      "4": "none",
    },
  },
  {
    id: "5",
    name: "Pierre Rousseau",
    email: "pierre@example.com",
    role: "manager",
    companyAccess: {
      "1": "editor",
      "2": "editor",
      "3": "editor",
      "4": "viewer",
    },
  },
];

const roleIcons = {
  admin: Crown,
  manager: Shield,
  user: User,
};

const roleColors = {
  admin: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  manager: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  user: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const roleLabels = {
  admin: "Admin",
  manager: "Manager",
  user: "Utilisateur",
};

const accessIcons = {
  editor: Edit,
  viewer: Eye,
  none: Ban,
};

const accessColors = {
  editor: "text-green-600",
  viewer: "text-blue-600",
  none: "text-gray-400",
};

const accessLabels = {
  editor: "Éditeur",
  viewer: "Lecteur",
  none: "Aucun accès",
};

export function CompanyAccessDialog({
  open,
  onClose,
  companyId,
  companyName,
}: CompanyAccessDialogProps) {
  const [userAccess, setUserAccess] = useState<{
    [userId: string]: "editor" | "viewer" | "none";
  }>(
    users.reduce((acc, user) => {
      acc[user.id] = user.companyAccess[companyId] || "none";
      return acc;
    }, {} as { [userId: string]: "editor" | "viewer" | "none" })
  );

  const handleAccessChange = (userId: string, access: "editor" | "viewer" | "none") => {
    setUserAccess((prev) => ({
      ...prev,
      [userId]: access,
    }));
  };

  const handleSave = () => {
    // Ici vous pouvez sauvegarder les changements dans votre backend
    toast.success(`Accès mis à jour pour ${companyName}`);
    onClose();
  };

  const getAccessCount = (access: "editor" | "viewer" | "none") => {
    return Object.values(userAccess).filter((a) => a === access).length;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl shadow-3d-strong border-2 glass-morphism">
        <DialogHeader>
          <DialogTitle className="text-2xl">Gérer les accès</DialogTitle>
          <DialogDescription>
            Gérez les utilisateurs de <span className="font-medium">{companyName}</span>
          </DialogDescription>
        </DialogHeader>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Card className="p-3 bg-green-500/10 border-green-500/20">
            <div className="flex items-center gap-2">
              <Edit className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-xs text-green-600/80">Éditeurs</p>
                <p className="text-xl font-medium text-green-600">{getAccessCount("editor")}</p>
              </div>
            </div>
          </Card>
          <Card className="p-3 bg-blue-500/10 border-blue-500/20">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-xs text-blue-600/80">Lecteurs</p>
                <p className="text-xl font-medium text-blue-600">{getAccessCount("viewer")}</p>
              </div>
            </div>
          </Card>
          <Card className="p-3 bg-gray-500/10 border-gray-500/20">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 text-gray-600" />
              <div>
                <p className="text-xs text-gray-600/80">Sans accès</p>
                <p className="text-xl font-medium text-gray-600">{getAccessCount("none")}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Users List */}
        <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
          {users.map((user, index) => {
            const RoleIcon = roleIcons[user.role];
            const AccessIcon = accessIcons[userAccess[user.id]];
            
            return (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="p-4 glass-morphism border">
                  <div className="flex items-center justify-between gap-4">
                    {/* User Info */}
                    <div className="flex items-center gap-3 flex-1">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-3d-strong">
                        {user.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{user.name}</p>
                          <Badge className={`${roleColors[user.role]} border text-xs`}>
                            <RoleIcon className="h-3 w-3 mr-1" />
                            {roleLabels[user.role]}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>

                    {/* Access Selector */}
                    <div className="flex items-center gap-3">
                      <AccessIcon className={`h-5 w-5 ${accessColors[userAccess[user.id]]}`} />
                      <Select
                        value={userAccess[user.id]}
                        onValueChange={(value: any) => handleAccessChange(user.id, value)}
                      >
                        <SelectTrigger className="w-40 shadow-3d-strong">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editor">
                            <div className="flex items-center gap-2">
                              <Edit className="h-4 w-4 text-green-600" />
                              <span>Éditeur</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="viewer">
                            <div className="flex items-center gap-2">
                              <Eye className="h-4 w-4 text-blue-600" />
                              <span>Lecteur</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="none">
                            <div className="flex items-center gap-2">
                              <Ban className="h-4 w-4 text-gray-600" />
                              <span>Aucun accès</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <DialogFooter className="flex gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSave} className="shadow-3d-strong">
            <Check className="h-4 w-4 mr-2" />
            Enregistrer les modifications
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
