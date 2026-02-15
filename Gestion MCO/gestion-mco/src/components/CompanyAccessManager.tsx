import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Users, Plus, Trash2, Edit2, Mail, Loader2, AlertCircle, UserPlus } from "lucide-react";
import { toast } from "sonner";

interface CompanyAccessManagerProps {
  organizationId: string;
  organizationName: string;
  currentUserId: string;
  currentUserRole: "admin" | "member" | "creator" | "reader";
  onClose?: () => void;
}

export function CompanyAccessManager({ organizationId, organizationName, currentUserId, currentUserRole, onClose }: CompanyAccessManagerProps) {
  const [users, setUsers] = useState([]);
  const [allProfiles, setAllProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [newUserRole, setNewUserRole] = useState("member");

  useEffect(() => {
    loadData();
  }, [organizationId]);

  const loadData = async () => {
    setLoading(true);
    try {
      console.log("🔍 CompanyAccessManager: Chargement pour org:", organizationId);
      
      // 1. Charger les membres de l'organisation
      const { data: members, error: mError } = await supabase
        .from('organization_members')
        .select('*')
        .eq('organization_id', organizationId);
      
      if (mError) {
        console.error("❌ Erreur chargement membres:", mError);
        throw mError;
      }
      
      console.log("✅ Membres chargés:", members?.length || 0);

      // 2. Charger TOUS les profils pour faire la correspondance manuelle (plus fiable que le inner join)
      const { data: profiles, error: pError } = await supabase
        .from('user_profiles')
        .select('*');
      
      if (pError) {
        console.error("❌ Erreur chargement profils:", pError);
        throw pError;
      }
      
      console.log("✅ Profils chargés:", profiles?.length || 0);
      setAllProfiles(profiles || []);

      // 3. Fusionner les données
      const combined = (members as any[]).map((m: any) => {
        const profile = (profiles as any[]).find((p: any) => p.id === m.user_id);
        return {
          id: m.user_id,
          name: profile?.name || "Sans nom",
          email: profile?.email || "Pas d'email",
          role: m.role,
          addedAt: m.created_at
        };
      });

      console.log("✅ Utilisateurs fusionnés:", combined.length);
      setUsers(combined);
    } catch (error) {
      console.error("❌ Erreur chargement membres:", error);
      toast.error("Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return toast.error("Sélectionnez un utilisateur");
    
    try {
      const { error } = await supabase
        .from('organization_members')
        .insert([{ 
          organization_id: organizationId, 
          user_id: selectedUserId, 
          role: newUserRole 
        }] as any);

      if (error) {
        if (error.code === '23505') throw new Error("Déjà membre");
        throw error;
      }

      toast.success("Utilisateur ajouté !");
      setShowAddDialog(false);
      loadData();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDeleteMember = async (userId: string) => {
    if (!confirm("Retirer ce membre ?")) return;
    const { error } = await supabase
      .from('organization_members')
      .delete()
      .match({ organization_id: organizationId, user_id: userId });

    if (error) toast.error("Erreur suppression");
    else {
      toast.success("Membre retiré");
      loadData();
    }
  };

  return (
    <div className="p-2 dark">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold flex items-center gap-2 text-white">
            <Users className="h-5 w-5 text-cyan-400" />
            Gestion des accès
          </h3>
          <p className="text-cyan-200/60 text-sm">{organizationName}</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)} className="bg-cyan-600 hover:bg-cyan-500">
          <UserPlus className="h-4 w-4 mr-2" /> Ajouter
        </Button>
      </div>

      <div className="border border-white/10 rounded-lg bg-white/10 backdrop-blur-md">
        {loading ? (
          <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-cyan-400" /></div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead className="text-cyan-400">Utilisateur</TableHead>
                <TableHead className="text-cyan-400">Rôle</TableHead>
                <TableHead className="text-right text-cyan-400">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user: any) => (
                <TableRow key={user.id} className="border-white/5">
                  <TableCell>
                    <div className="font-medium text-white">{user.name}</div>
                    <div className="text-xs text-white/50">{user.email}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="border-cyan-500/30 text-cyan-300">
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteMember(user.id)}>
                      <Trash2 className="h-4 w-4 text-red-400" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-2 border-cyan-500/50 text-white shadow-2xl shadow-cyan-500/20">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-cyan-400 flex items-center gap-2">
              <UserPlus className="h-6 w-6" />
              Ajouter un membre
            </DialogTitle>
            <DialogDescription className="text-cyan-200/70">
              Sélectionnez un utilisateur et attribuez-lui un rôle
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-6">
            {/* Sélecteur d'utilisateur */}
            <div className="space-y-3">
              <Label className="text-cyan-300 font-semibold text-sm">Choisir un utilisateur</Label>
              <Select onValueChange={setSelectedUserId} value={selectedUserId}>
                <SelectTrigger className="bg-slate-800/90 border-2 border-cyan-500/30 text-white hover:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500 h-12">
                  <SelectValue placeholder="Sélectionner un utilisateur..." />
                </SelectTrigger>
                <SelectContent 
                  className="bg-white/10 border-2 border-cyan-500/50 text-white"
                  position="popper"
                  sideOffset={8}
                  style={{ zIndex: 999999 }}
                >
                  {allProfiles
                    .filter(p => !users.some((u: any) => u.id === p.id))
                    .map((p: any) => (
                      <SelectItem 
                        key={p.id} 
                        value={p.id}
                        className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 cursor-pointer py-3"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-white">{p.name || "Sans nom"}</span>
                          <span className="text-xs text-cyan-300/70">{p.email}</span>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sélecteur de rôle */}
            <div className="space-y-3">
              <Label className="text-cyan-300 font-semibold text-sm">Rôle dans l'organisation</Label>
              <Select value={newUserRole} onValueChange={setNewUserRole}>
                <SelectTrigger className="bg-slate-800/90 border-2 border-cyan-500/30 text-white hover:border-cyan-400/50 focus:ring-2 focus:ring-cyan-500 h-12">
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
                  <SelectItem value="member" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-blue-500 text-blue-300 bg-blue-900/50">Membre</Badge>
                      <span className="text-xs text-gray-400">Accès standard</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="admin" className="hover:bg-cyan-600/20 focus:bg-cyan-600/30 py-3">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="border-cyan-500 text-cyan-300 bg-cyan-900/50">Administrateur</Badge>
                      <span className="text-xs text-gray-400">Tous les droits</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowAddDialog(false)}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Annuler
            </Button>
            <Button 
              onClick={handleAddMember} 
              disabled={!selectedUserId}
              className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold h-11 shadow-lg shadow-cyan-500/30"
            >
              <Plus className="h-4 w-4 mr-2" />
              Confirmer l'ajout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}