import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { supabase } from "../../../lib/supabase";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

interface AddDriverModalProps {
  open: boolean;
  onClose: () => void;
  organizationId: string | null;
  onDriverAdded: () => void;
}

export function AddDriverModal({ open, onClose, organizationId, onDriverAdded }: AddDriverModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [color, setColor] = useState("#a855f7"); // Couleur par défaut violette
  const [loading, setLoading] = useState(false);

  // Fonction pour formater le nom : Première lettre du prénom en majuscule, Nom en majuscules
  const formatName = (inputName: string): { prenom: string; nom: string } => {
    const parts = inputName.split(' ').filter(Boolean);
    if (parts.length === 0) return { prenom: "", nom: "" };
    
    const prenom = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
    const nom = parts.slice(1).map(part => part.toUpperCase()).join(' ');
    
    return { prenom, nom };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!organizationId) {
      toast.error("Aucune organisation sélectionnée");
      return;
    }

    if (!name.trim()) {
      toast.error("Le nom est requis");
      return;
    }

    if (!email.trim()) {
      toast.error("L'email est requis");
      return;
    }

    setLoading(true);

    try {
      // 1. Vérifier si l'utilisateur existe déjà dans user_profiles
      const { data: existingUser, error: checkError } = await supabase
        .from("user_profiles")
        .select("id, email")
        .eq("email", email.trim().toLowerCase())
        .single();

      let userId: string;

      if (existingUser) {
        // L'utilisateur existe déjà
        userId = existingUser.id;
        toast.info("Utilisateur existant trouvé, ajout à l'organisation...");
      } else {
        // Créer un nouveau profil utilisateur (sans créer de compte auth)
        // Note: Dans un vrai scénario, on devrait créer un compte auth, mais pour simplifier
        // on crée juste un profil avec un ID généré
        // Formater le nom : 1ère lettre prénom majuscule, nom en majuscules
        const { prenom, nom } = formatName(name.trim());
        const formattedName = nom ? `${prenom} ${nom}` : prenom;

        const { data: newProfile, error: profileError } = await supabase
          .from("user_profiles")
          .insert({
            email: email.trim().toLowerCase(),
            name: formattedName,
            role: "member",
          })
          .select()
          .single();

        if (profileError) {
          // Si erreur de doublon, réessayer de récupérer
          if (profileError.code === "23505") {
            const { data: retryUser } = await supabase
              .from("user_profiles")
              .select("id")
              .eq("email", email.trim().toLowerCase())
              .single();
            
            if (retryUser) {
              userId = retryUser.id;
            } else {
              throw profileError;
            }
          } else {
            throw profileError;
          }
        } else {
          userId = newProfile.id;
        }
      }

      // 2. Ajouter à organization_members avec le rôle 'driver' (compatible avec la contrainte)
      const { error: memberError } = await supabase
        .from("organization_members")
        .insert({
          organization_id: organizationId,
          user_id: userId,
          role: "driver", // Utiliser 'driver' au lieu de 'chauffeur' pour respecter la contrainte
        });

      if (memberError) {
        // Si déjà membre, mettre à jour le rôle
        if (memberError.code === "23505") {
          const { error: updateError } = await supabase
            .from("organization_members")
            .update({ role: "driver" }) // Utiliser 'driver' au lieu de 'chauffeur'
            .eq("organization_id", organizationId)
            .eq("user_id", userId);

          if (updateError) throw updateError;
          toast.success("Rôle du chauffeur mis à jour");
        } else {
          throw memberError;
        }
      } else {
        toast.success("Chauffeur ajouté avec succès");
      }

      // Réinitialiser le formulaire
      setName("");
      setEmail("");
      setColor("#a855f7");
      onDriverAdded();
      onClose();
    } catch (error: any) {
      console.error("Erreur ajout chauffeur:", error);
      toast.error(error.message || "Erreur lors de l'ajout du chauffeur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-purple-950 to-indigo-950 border-purple-500/30">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Ajouter un chauffeur
          </DialogTitle>
          <DialogDescription className="text-purple-300">
            Ajoutez un nouveau chauffeur à l'organisation. Le chauffeur sera automatiquement assigné au rôle 'chauffeur'.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-purple-200">
              Nom complet *
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: jean dupont (sera formaté en 'Jean DUPONT')"
              className="bg-purple-900/20 border-purple-500/30 text-white placeholder:text-purple-400"
              required
            />
            {name.trim() && (() => {
              const formatted = formatName(name);
              return (
                <p className="text-xs text-purple-300 mt-1">
                  Formaté: <span className="font-semibold">{formatted.prenom} {formatted.nom}</span>
                </p>
              );
            })()}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-purple-200">
              Email *
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="chauffeur@example.com"
              className="bg-purple-900/20 border-purple-500/30 text-white placeholder:text-purple-400"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="color" className="text-purple-200">
              Couleur de colonne
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-20 h-10 bg-purple-900/20 border-purple-500/30 cursor-pointer"
              />
              <Input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#a855f7"
                className="flex-1 bg-purple-900/20 border-purple-500/30 text-white placeholder:text-purple-400"
              />
            </div>
            <p className="text-xs text-purple-400">
              Cette couleur sera utilisée pour la colonne du chauffeur dans le planning
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-purple-500/30 text-purple-200 hover:bg-purple-900/30"
              disabled={loading}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-3d-strong"
              disabled={loading}
            >
              {loading ? "Ajout en cours..." : "Ajouter le chauffeur"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
