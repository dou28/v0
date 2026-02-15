import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { CompanyAccessDialog } from "./CompanyAccessDialog";
import { supabase } from "@/utils/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { 
  Building2, 
  Lock, 
  PlusCircle, 
  Shield, 
  UserCog,
  Users,
  Crown
} from "lucide-react";
import { toast } from "sonner";

interface Company {
  id: string;
  name: string;
  role: "creator" | "admin" | "member";
  type: "transport" | "multi-management" | "mechanic" | "budget" | "taxi" | "planning";
}

interface CompanyAccessPanelProps {
  userRole?: "admin" | "manager" | "user";
  onManageAccess?: (companyId: string) => void;
  onCreateCompany?: () => void;
}

const companies: Company[] = [
  { id: "1", name: "Transport Express", role: "admin", type: "transport" },
  { id: "2", name: "Auto Réparation Pro", role: "member", type: "mechanic" },
  { id: "3", name: "Manufaktur Entreprise", role: "creator", type: "budget" },
  { id: "4", name: "Taxi Parisien", role: "admin", type: "taxi" },
];

const roleConfig = {
  creator: {
    label: "Créateur",
    color: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    icon: Crown,
  },
  admin: {
    label: "Administrateur",
    color: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: Shield,
  },
  member: {
    label: "Membre",
    color: "bg-gray-500/10 text-gray-600 border-gray-500/20",
    icon: Users,
  },
};

const typeIcons = {
  transport: "🚚",
  "multi-management": "🏢",
  mechanic: "🔧",
  budget: "📊",
  taxi: "🚕",
  planning: "📅",
};

export function CompanyAccessPanel({
  userRole = "user",
  onManageAccess,
  onCreateCompany,
}: CompanyAccessPanelProps) {
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [showAccessDialog, setShowAccessDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState("");
  const [newCompanyType, setNewCompanyType] = useState<Company["type"]>("transport");
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Charger les organisations depuis Supabase
  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      setCurrentUserId(user.id);

      // Récupérer les organisations dont l'utilisateur est membre
      const { data: memberData, error: memberError } = await supabase
        .from('organization_members')
        .select('organization_id, role, organizations(*)')
        .eq('user_id', user.id);

      if (memberError) throw memberError;

      const orgs: Company[] = (memberData || []).map((m: any) => ({
        id: m.organization_id,
        name: m.organizations?.name || 'Organisation sans nom',
        role: m.role as "creator" | "admin" | "member",
        type: m.organizations?.type || "transport",
      }));

      setCompaniesList(orgs);
    } catch (error) {
      console.error("Erreur chargement organisations:", error);
      toast.error("Impossible de charger les organisations");
    } finally {
      setLoading(false);
    }
  };

  // Seuls les admins peuvent voir ce panneau
  if (userRole !== "admin") {
    return null;
  }

  const handleManageAccess = (company: Company) => {
    setSelectedCompany(company);
    setShowAccessDialog(true);
    onManageAccess?.(company.id);
  };

  const handleCreateCompany = async () => {
    if (!newCompanyName.trim()) {
      toast.error("Le nom de l'entreprise est requis");
      return;
    }

    if (!currentUserId) {
      toast.error("Utilisateur non authentifié");
      return;
    }

    try {
      // 1. Créer l'organisation
      const { data: newOrg, error: orgError } = await supabase
        .from('organizations')
        .insert({
          name: newCompanyName,
          type: newCompanyType,
          created_by: currentUserId,
          status: 'active',
        })
        .select()
        .single();

      if (orgError) throw orgError;

      // 2. Ajouter le créateur comme membre avec rôle "creator"
      const { error: memberError } = await supabase
        .from('organization_members')
        .insert({
          organization_id: newOrg.id,
          user_id: currentUserId,
          role: 'creator',
        });

      if (memberError) throw memberError;

      toast.success(`Entreprise "${newCompanyName}" créée avec succès`);
      
      // Recharger les organisations
      loadOrganizations();
      
      // Réinitialiser le formulaire
      setNewCompanyName("");
      setNewCompanyType("transport");
      setShowCreateDialog(false);
      
      onCreateCompany?.();
    } catch (error: any) {
      console.error("Erreur création entreprise:", error);
      toast.error("Erreur lors de la création: " + error.message);
    }
  };

  const handleOpenCreateDialog = () => {
    setShowCreateDialog(true);
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3">
            <h2 className="text-3xl tracking-tight">Gestion multi-entreprises</h2>
            <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">
              <Shield className="h-3 w-3 mr-1" />
              Réservé aux administrateurs
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Gérez les accès utilisateurs pour chaque entreprise individuellement
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-muted-foreground">Chargement des organisations...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Companies Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companiesList.map((company, index) => {
            const RoleIcon = roleConfig[company.role].icon;

            return (
              <motion.div
                key={company.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card3D>
                  <Card className="p-5 shadow-3d-strong border-2 glass-morphism hover:border-primary/50 transition-all">
                    <div className="space-y-4">
                      {/* Company Icon & Name */}
                      <div className="flex items-start gap-3">
                        <div className="text-3xl">{typeIcons[company.type]}</div>
                        <div className="flex-1">
                          <h3 className="font-medium mb-1">{company.name}</h3>
                          <Badge
                            className={`${roleConfig[company.role].color} border text-xs`}
                          >
                            <RoleIcon className="h-3 w-3 mr-1" />
                            {roleConfig[company.role].label}
                          </Badge>
                        </div>
                      </div>

                      {/* Manage Access Button */}
                      <Button
                        variant="outline"
                        className="w-full shadow-3d-strong hover:shadow-3d-float transition-all"
                        onClick={() => handleManageAccess(company)}
                      >
                        <Lock className="h-4 w-4 mr-2" />
                        Gérer les accès
                      </Button>
                    </div>
                  </Card>
                </Card3D>
              </motion.div>
            );
          })}

          {/* Create Company Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: companiesList.length * 0.1 }}
          >
            <Card3D>
              <Card className="p-5 shadow-3d-strong border-2 border-dashed glass-morphism hover:border-primary/50 transition-all cursor-pointer group">
                <button
                  onClick={handleOpenCreateDialog}
                  className="w-full h-full flex flex-col items-center justify-center gap-3 py-6"
                >
                  <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full shadow-3d-strong group-hover:scale-110 transition-transform">
                    <PlusCircle className="h-8 w-8 text-white" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium mb-1">Créer une entreprise</p>
                    <p className="text-sm text-muted-foreground">
                      Ajouter une nouvelle entreprise
                    </p>
                  </div>
                </button>
              </Card>
            </Card3D>
          </motion.div>
        </div>

        {/* Info Banner */}
        <Card className="p-4 bg-blue-500/10 border-blue-500/20">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-blue-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-blue-600">Gestion multi-entreprises</p>
              <p className="text-sm text-blue-600/80">
                Vous pouvez gérer les accès utilisateurs pour chaque entreprise individuellement.
                Cliquez sur "Gérer les accès" pour modifier les permissions.
              </p>
            </div>
          </div>
        </Card>
        </>
        )}
      </div>

      {/* Access Management Dialog */}
      {selectedCompany && (
        <CompanyAccessDialog
          open={showAccessDialog}
          onClose={() => setShowAccessDialog(false)}
          companyId={selectedCompany.id}
          companyName={selectedCompany.name}
        />
      )}

      {/* Create Company Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Créer une entreprise</DialogTitle>
            <DialogDescription>
              Ajoutez une nouvelle entreprise à votre compte.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom de l'entreprise</Label>
              <Input
                id="name"
                placeholder="Nom de l'entreprise"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Type d'entreprise</Label>
              <Select
                value={newCompanyType}
                onValueChange={(value) => setNewCompanyType(value as Company["type"])}
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Type d'entreprise">
                    {typeIcons[newCompanyType]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="transport">
                    <div className="text-3xl">{typeIcons.transport}</div>
                    Transport
                  </SelectItem>
                  <SelectItem value="multi-management">
                    <div className="text-3xl">{typeIcons["multi-management"]}</div>
                    Multi-gestion
                  </SelectItem>
                  <SelectItem value="mechanic">
                    <div className="text-3xl">{typeIcons.mechanic}</div>
                    Mécanique
                  </SelectItem>
                  <SelectItem value="budget">
                    <div className="text-3xl">{typeIcons.budget}</div>
                    Budget
                  </SelectItem>
                  <SelectItem value="taxi">
                    <div className="text-3xl">{typeIcons.taxi}</div>
                    Taxi
                  </SelectItem>
                  <SelectItem value="planning">
                    <div className="text-3xl">{typeIcons.planning}</div>
                    Planning & Dispatch
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
            >
              Annuler
            </Button>
            <Button type="button" onClick={handleCreateCompany}>
              Créer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}