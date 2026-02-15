import { Settings } from "./Settings";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Settings as SettingsIcon } from "lucide-react";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            Paramètres
          </DialogTitle>
          <DialogDescription>
            Configuration de votre gestion de flotte
          </DialogDescription>
        </DialogHeader>
        
        <div className="mt-4">
          <Settings />
        </div>
      </DialogContent>
    </Dialog>
  );
}
