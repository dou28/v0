import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../ui/dialog";
import { Button } from "../../ui/button";
import { Label } from "../../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Settings } from "lucide-react";

interface DisplaySettingsModalProps {
  open: boolean;
  onClose: () => void;
  timeStart: number;
  timeEnd: number;
  timeStep: number;
  columnWidth?: number;
  onSave: (settings: { timeStart: number; timeEnd: number; timeStep: number; columnWidth?: number }) => void;
}

const TIME_OPTIONS = Array.from({ length: 24 }, (_, i) => i); // 0-23
const TIME_STEP_OPTIONS = [5, 10, 15, 30, 60]; // minutes

const COLUMN_WIDTH_OPTIONS = [150, 180, 200, 220, 250, 300]; // pixels

export function DisplaySettingsModal({
  open,
  onClose,
  timeStart,
  timeEnd,
  timeStep,
  columnWidth = 200,
  onSave,
}: DisplaySettingsModalProps) {
  const [localTimeStart, setLocalTimeStart] = useState(timeStart);
  const [localTimeEnd, setLocalTimeEnd] = useState(timeEnd);
  const [localTimeStep, setLocalTimeStep] = useState(timeStep);
  const [localColumnWidth, setLocalColumnWidth] = useState(columnWidth);

  const handleSave = () => {
    if (localTimeStart >= localTimeEnd) {
      alert("L'heure de début doit être inférieure à l'heure de fin");
      return;
    }
    onSave({
      timeStart: localTimeStart,
      timeEnd: localTimeEnd,
      timeStep: localTimeStep,
      columnWidth: localColumnWidth,
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-purple-950 to-indigo-950 border-purple-500/30">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Paramètres d'affichage
          </DialogTitle>
          <DialogDescription className="text-purple-300">
            Configurez l'amplitude horaire et le pas de temps pour le planning
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Amplitude horaire */}
          <div className="space-y-3">
            <Label className="text-purple-200 text-sm font-semibold">
              Amplitude horaire
            </Label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="timeStart" className="text-purple-300 text-xs">
                  Heure de début
                </Label>
                <Select
                  value={localTimeStart.toString()}
                  onValueChange={(value) => setLocalTimeStart(parseInt(value))}
                >
                  <SelectTrigger
                    id="timeStart"
                    className="bg-purple-900/20 border-purple-500/30 text-white"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-purple-900 border-purple-500/30">
                    {TIME_OPTIONS.map((hour) => (
                      <SelectItem
                        key={hour}
                        value={hour.toString()}
                        className="text-white hover:bg-purple-800"
                      >
                        {String(hour).padStart(2, "0")}:00
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="timeEnd" className="text-purple-300 text-xs">
                  Heure de fin
                </Label>
                <Select
                  value={localTimeEnd.toString()}
                  onValueChange={(value) => setLocalTimeEnd(parseInt(value))}
                >
                  <SelectTrigger
                    id="timeEnd"
                    className="bg-purple-900/20 border-purple-500/30 text-white"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-purple-900 border-purple-500/30">
                    {TIME_OPTIONS.map((hour) => (
                      <SelectItem
                        key={hour}
                        value={hour.toString()}
                        className="text-white hover:bg-purple-800"
                      >
                        {String(hour).padStart(2, "0")}:00
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Pas de temps */}
          <div className="space-y-3">
            <Label htmlFor="timeStep" className="text-purple-200 text-sm font-semibold">
              Pas de temps
            </Label>
            <Select
              value={localTimeStep.toString()}
              onValueChange={(value) => setLocalTimeStep(parseInt(value))}
            >
              <SelectTrigger
                id="timeStep"
                className="bg-purple-900/20 border-purple-500/30 text-white"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-purple-900 border-purple-500/30">
                {TIME_STEP_OPTIONS.map((step) => (
                  <SelectItem
                    key={step}
                    value={step.toString()}
                    className="text-white hover:bg-purple-800"
                  >
                    {step} minutes
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-purple-400">
              Intervalle entre les lignes de la grille horaire
            </p>
          </div>

          {/* Zoom / Largeur des colonnes */}
          <div className="space-y-3">
            <Label htmlFor="columnWidth" className="text-purple-200 text-sm font-semibold">
              Largeur des colonnes (Zoom)
            </Label>
            <Select
              value={localColumnWidth.toString()}
              onValueChange={(value) => setLocalColumnWidth(parseInt(value))}
            >
              <SelectTrigger
                id="columnWidth"
                className="bg-purple-900/20 border-purple-500/30 text-white"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-purple-900 border-purple-500/30">
                {COLUMN_WIDTH_OPTIONS.map((width) => (
                  <SelectItem
                    key={width}
                    value={width.toString()}
                    className="text-white hover:bg-purple-800"
                  >
                    {width}px {width <= 180 ? "(Compact)" : width >= 250 ? "(Large)" : "(Normal)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-purple-400">
              Ajustez la largeur des colonnes chauffeurs pour optimiser l'affichage
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-purple-500/30 text-purple-200 hover:bg-purple-900/30"
          >
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-3d-strong"
          >
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
