import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Building2, Plus, Trash2, Loader2, Check, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/utils/supabase/client";
import { formatDateFr } from "@/utils/formatters";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface UserOrganizationsManagerProps {
  userId: string;
  userName: string;
  open: boolean;
  onClose: () => void;
}

interface Organization {
  id: string;
  name: string;
  type: string;
}

interface UserOrg {
  userId: string;
  role: string;
  addedAt: string;
  orgId: string;
  orgName: string;
}

export function UserOrganizationsManager({ userId, userName, open, onClose }: UserOrganizationsManagerProps) {
  const [loading, setLoading] = useState(true);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [userOrgs, setUserOrgs] = useState<UserOrg[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("member");
  const [adding, setAdding] = useState(false);
  
  // Force Add états
  const [showForceAdd, setShowForceAdd] = useState(false);
  const [forceAddEmail, setForceAddEmail] = useState("");
  const [forceAddOrgId, setForceAddOrgId] = useState("");
  const [forceAddRole, setForceAddRole] = useState("member");
  const [forceAdding, setForceAdding] = useState(false);

  // Charger toutes les organisations et les organisations de l'utilisateur
  const loadData = async () => {
    try {
      setLoading(true);
      console.log("📥 Chargement organisations pour userId:", userId);

      // 1. Charger toutes les organisations
      const { data: allOrgsData, error: allOrgsError } = await supabase
        .from('organizations')
        .select('id, name, type')
        .eq('is_deleted', false); // Ne pas montrer les supprimées

      if (allOrgsError) {
        console.error("❌ Erreur chargement organisations:", allOrgsError);
        throw allOrgsError;
      }
      
      console.log("✅ Organisations chargées:", allOrgsData?.length, allOrgsData);
      setAllOrgs(allOrgsData || []);

      // 2. Charger les organisations de l'utilisateur
      const { data: userMembers, error: membersError } = await supabase
        .from('organization_members')
        .select(`
          role,
          added_at:created_at,
          organization_id,
          organizations (
            name
          )
        `)
        .eq('user_id', userId);

      if (membersError) {
        console.error("❌ Erreur chargement membres:", membersError);
        throw membersError;
      }

      // Mapper les résultats
      const userOrgsArray: UserOrg[] = (userMembers || []).map((m: any) => ({
        userId: userId,
        role: m.role,
        addedAt: m.added_at,
        orgId: m.organization_id,
        orgName: m.organizations?.name || "Organisation inconnue"
      }));

      console.log("✅ Organisations utilisateur:", userOrgsArray.length, userOrgsArray);
      setUserOrgs(userOrgsArray);
    } catch (error) {
      console.error("❌ Erreur chargement:", error);
      toast.error("Erreur lors du chargement des organisations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, userId]);

  // Ajouter l'utilisateur à une organisation
  const handleAddToOrganization = async () => {
    if (!selectedOrg) {
      toast.error("Veuillez sélectionner une organisation");
      return;
    }

    try {
      setAdding(true);
      console.log("➕ Ajout utilisateur à organisation:", {
        userId,
        organizationId: selectedOrg,
        role: selectedRole
      });

      const { error } = await supabase
        .from('organization_members')
        .insert({
          organization_id: selectedOrg,
          user_id: userId,
          role: selectedRole
        });

      if (error) {
        console.error("❌ Erreur Supabase:", error);
        
        // Gérer le cas spécifique de doublon
        if (error.code === '23505') {
          toast.error("Cet utilisateur est déjà membre de cette organisation !");
          await loadData(); // Recharger pour afficher le membre existant
          return;
        }
        
        throw error;
      }

      toast.success("Utilisateur ajouté à l'organisation !");
      setSelectedOrg("");
      setSelectedRole("member");
      await loadData(); // Recharger la liste
    } catch (error: any) {
      console.error("❌ Erreur ajout:", error);
      toast.error(error.message || "Erreur lors de l'ajout");
    } finally {
      setAdding(false);
    }
  };

  // Retirer l'utilisateur d'une organisation
  const handleRemove = async (orgId: string, orgName: string) => {
    const confirmed = confirm(`Retirer ${userName} de "${orgName}" ?`);
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from('organization_members')
        .delete()
        .match({ 
          organization_id: orgId, 
          user_id: userId 
        });

      if (error) throw error;

      toast.success("Utilisateur retiré de l'organisation !");
      await loadData();
    } catch (error) {
      console.error("Erreur suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  // Force Add Member - Ajout en force par email
  const forceAddMember = async () => {
    if (!forceAddEmail || !forceAddOrgId) {
      toast.error("Veuillez renseigner l'email et l'organisation");
      return;
    }

    try {
      setForceAdding(true);

      // 1. Trouver l'utilisateur par email
      const { data: profiles, error: profileError } = await supabase
        .from('user_profiles')
        .select('id, email')
        .eq('email', forceAddEmail.toLowerCase().trim())
        .single();

      if (profileError || !profiles) {
        toast.error("Utilisateur introuvable avec cet email");
        return;
      }

      // 2. Vérifier si déjà membre
      const { data: existingMember } = await supabase
        .from('organization_members')
        .select('*')
        .match({
          organization_id: forceAddOrgId,
          user_id: profiles.id
        })
        .single();

      if (existingMember) {
        toast.error("Cet utilisateur est déjà membre de cette organisation");
        return;
      }

      // 3. Ajouter en force
      const { error: insertError } = await supabase
        .from('organization_members')
        .insert({
          organization_id: forceAddOrgId,
          user_id: profiles.id,
          role: forceAddRole
        });

      if (insertError) throw insertError;

      toast.success(`✅ ${profiles.email} ajouté en force !`);
      
      // Réinitialiser le formulaire
      setForceAddEmail("");
      setForceAddOrgId("");
      setForceAddRole("member");
      setShowForceAdd(false);
      
      // Rafraîchir la liste
      await loadData();
    } catch (error) {
      console.error("Erreur force add:", error);
      toast.error("Erreur lors de l'ajout en force");
    } finally {
      setForceAdding(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "creator":
        return "bg-purple-500";
      case "admin":
        return "bg-blue-500";
      case "manager":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl min-w-[900px] max-h-[85vh] overflow-y-auto bg-white/10 backdrop-blur-xl border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Building2 className="h-6 w-6 text-blue-500" />
            Organisations de {userName}
          </DialogTitle>
          <DialogDescription>
            Gérez les organisations auxquelles cet utilisateur a accès
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Force Add - Ajout en force */}
          <Card className="p-4 bg-orange-500/5 border-orange-500/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                Ajout en force (Admin)
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForceAdd(!showForceAdd)}
              >
                {showForceAdd ? "Masquer" : "Afficher"}
              </Button>
            </div>

            {showForceAdd && (
              <div className="space-y-3 mt-4">
                <p className="text-xs text-orange-600 dark:text-orange-400 mb-3">
                  ⚠️ Cet outil permet d'ajouter un utilisateur même s'il n'est pas dans la liste de sélection.
                </p>
                
                <div className="space-y-2">
                  <Label htmlFor="force-email">Email de l'utilisateur</Label>
                  <Input
                    id="force-email"
                    type="email"
                    placeholder="utilisateur@example.com"
                    value={forceAddEmail}
                    onChange={(e) => setForceAddEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="force-org">Organisation</Label>
                  <Select value={forceAddOrgId} onValueChange={setForceAddOrgId}>
                    <SelectTrigger id="force-org" className="bg-slate-800/90 border-orange-500/30">
                      <SelectValue placeholder="Sélectionner une organisation" />
                    </SelectTrigger>
                    <SelectContent 
                      className="bg-white/10 border-orange-500/50 text-white"
                      style={{ zIndex: 999999 }}
                    >
                      {allOrgs.map((org) => (
                        <SelectItem 
                          key={org.id} 
                          value={org.id}
                          className="hover:bg-orange-600/20 focus:bg-orange-600/30"
                        >
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="force-role">Rôle</Label>
                  <Select value={forceAddRole} onValueChange={setForceAddRole}>
                    <SelectTrigger id="force-role" className="bg-slate-800/90 border-orange-500/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent 
                      className="bg-white/10 border-orange-500/50 text-white"
                      style={{ zIndex: 999999 }}
                    >
                      <SelectItem value="reader" className="hover:bg-orange-600/20 focus:bg-orange-600/30">
                        <Badge variant="outline" className="border-gray-500 text-gray-300">Lecteur</Badge>
                      </SelectItem>
                      <SelectItem value="member" className="hover:bg-orange-600/20 focus:bg-orange-600/30">
                        <Badge variant="outline" className="border-blue-500 text-blue-300">Membre</Badge>
                      </SelectItem>
                      <SelectItem value="admin" className="hover:bg-orange-600/20 focus:bg-orange-600/30">
                        <Badge variant="outline" className="border-purple-500 text-purple-300">Admin</Badge>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={forceAddMember}
                  disabled={!forceAddEmail || !forceAddOrgId || forceAdding}
                  className="w-full bg-orange-600 hover:bg-orange-700"
                >
                  {forceAdding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Ajouter en force
                    </>
                  )}
                </Button>
              </div>
            )}
          </Card>

          {/* Ajouter à une organisation */}
          <Card className="p-6 bg-blue-500/5 border-blue-500/20">
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-400" />
              Ajouter à une organisation
              {allOrgs.length > 0 && (
                <Badge variant="outline" className="ml-2">
                  {allOrgs.filter((org) => !userOrgs.some((uo) => uo.orgId === org.id)).length} disponibles
                </Badge>
              )}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="org-select" className="text-blue-300 font-semibold">Organisation</Label>
                <Select value={selectedOrg} onValueChange={(value) => {
                  console.log("=".repeat(50));
                  console.log("🏢 Organisation sélectionnée:", value);
                  console.log("  - Nom:", allOrgs.find(o => o.id === value)?.name);
                  console.log("=".repeat(50));
                  setSelectedOrg(value);
                }}>
                  <SelectTrigger className="bg-slate-800/90 border-2 border-blue-500/30 text-white hover:border-blue-400/50 focus:ring-2 focus:ring-blue-500 h-11">
                    <SelectValue placeholder="Sélectionner une organisation" />
                  </SelectTrigger>
                  <SelectContent 
                    className="bg-white/10 border-2 border-blue-500/50 text-white"
                    position="popper"
                    sideOffset={8}
                    style={{ zIndex: 999999 }}
                  >
                    {allOrgs.length === 0 ? (
                      <div className="p-4 text-center text-gray-400">
                        Aucune organisation disponible
                      </div>
                    ) : (
                      allOrgs
                        .filter((org) => !userOrgs.some((uo) => uo.orgId === org.id))
                        .map((org) => (
                          <SelectItem 
                            key={org.id} 
                            value={org.id}
                            className="hover:bg-blue-600/20 focus:bg-blue-600/30 cursor-pointer py-3"
                          >
                            <div className="flex items-center gap-3">
                              <Building2 className="h-4 w-4 text-blue-400" />
                              <div className="flex flex-col gap-0.5">
                                <span className="font-medium text-white">{org.name}</span>
                                <span className="text-xs text-gray-400">{org.type}</span>
                              </div>
                            </div>
                          </SelectItem>
                        ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role-select" className="text-blue-300 font-semibold">Rôle</Label>
                <Select value={selectedRole} onValueChange={(value) => {
                  console.log("=".repeat(50));
                  console.log("👤 Rôle sélectionné:", value);
                  console.log("=".repeat(50));
                  setSelectedRole(value);
                }}>
                  <SelectTrigger className="bg-slate-800/90 border-2 border-blue-500/30 text-white hover:border-blue-400/50 focus:ring-2 focus:ring-blue-500 h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent 
                    className="bg-white/10 border-2 border-blue-500/50 text-white"
                    position="popper"
                    sideOffset={8}
                    style={{ zIndex: 999999 }}
                  >
                    <SelectItem value="reader" className="hover:bg-blue-600/20 focus:bg-blue-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-gray-500 text-gray-300 bg-white/5">Lecteur</Badge>
                        <span className="text-xs text-gray-400">Lecture seule</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="member" className="hover:bg-blue-600/20 focus:bg-blue-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-blue-500 text-blue-300 bg-blue-900/50">Membre</Badge>
                        <span className="text-xs text-gray-400">Accès standard</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="admin" className="hover:bg-blue-600/20 focus:bg-blue-600/30 py-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="border-purple-500 text-purple-300 bg-purple-900/50">Admin</Badge>
                        <span className="text-xs text-gray-400">Gestion complète</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="opacity-0">Action</Label>
                <Button
                  onClick={() => {
                    console.log("=".repeat(60));
                    console.log("🔘 BOUTON AJOUTER CLIQUÉ (UserOrganizationsManager) !");
                    console.log("  - selectedOrg:", selectedOrg);
                    console.log("  - selectedRole:", selectedRole);
                    console.log("  - userId:", userId);
                    console.log("  - Disabled?:", !selectedOrg || adding);
                    console.log("=".repeat(60));
                    handleAddToOrganization();
                  }}
                  disabled={!selectedOrg || adding}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  size="lg"
                >
                  {adding ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Ajouter
                </Button>
              </div>
            </div>
          </Card>

          {/* Liste des organisations */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-400" />
              Organisations ({userOrgs.length})
            </h3>

            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : userOrgs.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground border-dashed">
                <Building2 className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Aucune organisation</p>
                <p className="text-xs mt-1 opacity-70">
                  Utilisez le formulaire ci-dessus pour ajouter cet utilisateur à une organisation
                </p>
              </Card>
            ) : (
              <div className="space-y-2">
                {userOrgs.map((userOrg) => (
                  <motion.div
                    key={userOrg.orgId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="p-2 bg-blue-500/10 rounded-lg">
                            <Building2 className="h-5 w-5 text-blue-500" />
                          </div>
                          <div>
                            <p className="font-medium">{userOrg.orgName}</p>
                            <p className="text-sm text-muted-foreground">
                              Ajouté le {formatDateFr(userOrg.addedAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* Sélecteur de rôle */}
                          <div className="min-w-[150px]">
                            <Select
                              value={userOrg.role}
                              onValueChange={async (newRole) => {
                                try {
                                  const { error } = await supabase
                                    .from('organization_members')
                                    .update({ role: newRole })
                                    .match({
                                      organization_id: userOrg.orgId,
                                      user_id: userId
                                    });
                                  
                                  if (error) throw error;
                                  
                                  toast.success(`Rôle modifié pour ${userOrg.orgName}`);
                                  await loadData(); // Recharger les données
                                } catch (error) {
                                  console.error("Erreur changement rôle:", error);
                                  toast.error("Erreur lors du changement de rôle");
                                }
                              }}
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="reader">Lecteur</SelectItem>
                                <SelectItem value="member">Membre</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="creator" disabled>Créateur</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          {/* Bouton supprimer */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(userOrg.orgId, userOrg.orgName)}
                            className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                            disabled={userOrg.role === 'creator'}
                            title={userOrg.role === 'creator' ? 'Le créateur ne peut pas être retiré' : 'Retirer de l\'organisation'}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
