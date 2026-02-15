import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Plus } from "lucide-react";
import { cn } from "../../ui/utils";

interface AddVivierModalProps {
  open: boolean;
  onClose: () => void;
  onVivierAdded: (vivier: { name: string; color: string; icon?: string }) => void;
}

const VIVIER_ICONS = ["🚕", "👵", "📋", "🚌", "🚑", "🚗", "🏫", "🛒", "🏥", "✈️"];

export function AddVivierModal({ open, onClose, onVivierAdded }: AddVivierModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#a855f7");
  const [icon, setIcon] = useState("📋");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      return;
    }

    setLoading(true);

    try {
      onVivierAdded({
        name: name.trim(),
        color: color,
        icon: icon,
      });

      // Réinitialiser le formulaire
      setName("");
      setColor("#a855f7");
      setIcon("📋");
      onClose();
    } catch (error: any) {
      console.error("Erreur création vivier:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-purple-950 to-indigo-950 border-purple-500/30">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Ajouter un nouveau type de course
          </DialogTitle>
          <DialogDescription className="text-purple-300">
            Créez un nouveau vivier pour organiser vos récurrences (ex: Vérif, Scolaire, etc.)
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="vivier-name" className="text-purple-200">
              Nom du vivier *
            </Label>
            <Input
              id="vivier-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Vérif, Scolaire, Transport médical"
              className="bg-purple-900/20 border-purple-500/30 text-white placeholder:text-purple-400"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vivier-icon" className="text-purple-200">
              Icône (optionnel)
            </Label>
            <div className="flex gap-2 flex-wrap">
              {VIVIER_ICONS.map((ico) => (
                <button
                  key={ico}
                  type="button"
                  onClick={() => setIcon(ico)}
                  className={cn(
                    "w-10 h-10 rounded-lg border-2 transition-all flex items-center justify-center text-xl",
                    icon === ico
                      ? "border-purple-400 bg-purple-900/30 shadow-3d-strong"
                      : "border-purple-500/30 bg-purple-900/20 hover:bg-purple-900/30"
                  )}
                >
                  {ico}
                </button>
              ))}
            </div>
            <Input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="Ou saisissez une icône emoji"
              className="bg-purple-900/20 border-purple-500/30 text-white placeholder:text-purple-400 mt-2"
              maxLength={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vivier-color" className="text-purple-200">
              Couleur
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="vivier-color"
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
              disabled={loading || !name.trim()}
            >
              {loading ? "Création..." : "Créer le vivier"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
