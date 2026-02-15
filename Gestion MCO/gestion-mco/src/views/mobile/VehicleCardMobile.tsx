import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Car, User, Gauge, Edit, Calendar } from "lucide-react";
import { getExpiryStatus } from "@/components/StatusBadge";
import { formatKilometrage, formatDateFr, formatNomFamille } from "@/utils/formatters";

export interface VehicleCardMobileData {
  id: string;
  immatriculation: string;
  marque: string;
  modele: string;
  type?: string;
  chauffeur?: string;
  kmActuel?: number;
  km?: string;
  controle_technique?: string | null;
  date_mines?: string | null;
  statut?: string;
}

interface VehicleCardMobileProps {
  vehicle: VehicleCardMobileData;
  onModify: () => void;
}

export function VehicleCardMobile({ vehicle, onModify }: VehicleCardMobileProps) {
  const ctStatus = vehicle.controle_technique
    ? getExpiryStatus(vehicle.controle_technique, 30)
    : "danger";
  const minesStatus = vehicle.date_mines
    ? getExpiryStatus(vehicle.date_mines, 30)
    : null;
  const km = vehicle.kmActuel ?? (vehicle.km ? parseInt(String(vehicle.km).replace(/\s/g, ""), 10) : 0);

  const badgeClass = (status: string) => {
    switch (status) {
      case "danger":
        return "bg-red-500/90 text-white border-red-400";
      case "warning":
        return "bg-amber-500/90 text-white border-amber-400";
      default:
        return "bg-green-500/80 text-white border-green-400";
    }
  };

  return (
    <Card className="overflow-hidden border-2 shadow-lg active:scale-[0.98] transition-transform touch-manipulation">
      {/* En-tête : Immat en gros + icône type */}
      <div className="flex items-center justify-between gap-3 p-4 bg-muted/50 border-b">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Car className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-lg truncate" style={{ letterSpacing: "0.02em" }}>
              {vehicle.immatriculation}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {vehicle.marque} {vehicle.modele}
              {vehicle.type ? ` · ${vehicle.type}` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Corps : 2 colonnes Chauffeur / Dernier KM */}
      <div className="grid grid-cols-2 gap-3 p-4">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Chauffeur</p>
            <p className="font-medium truncate text-sm">
              {vehicle.chauffeur ? formatNomFamille(vehicle.chauffeur) : "—"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
            <Gauge className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Dernier KM</p>
            <p className="font-medium text-sm">
              {km > 0 ? formatKilometrage(km) : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Pied : dates CT / Mines avec pastilles + bouton Modifier */}
      <div className="flex flex-wrap items-center gap-2 p-4 pt-0">
        <div className="flex flex-wrap gap-2 flex-1 min-w-0">
          {vehicle.controle_technique && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border ${badgeClass(ctStatus)}`}
              title={`CT ${formatDateFr(vehicle.controle_technique)}`}
            >
              <Calendar className="h-3 w-3" />
              CT {formatDateFr(vehicle.controle_technique)}
            </span>
          )}
          {vehicle.date_mines && minesStatus && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border ${badgeClass(minesStatus)}`}
              title={`Mines ${formatDateFr(vehicle.date_mines)}`}
            >
              Mines {formatDateFr(vehicle.date_mines)}
            </span>
          )}
          {!vehicle.controle_technique && !vehicle.date_mines && (
            <span className="text-xs text-muted-foreground">Aucune date d’échéance</span>
          )}
        </div>
        <Button
          size="sm"
          variant="default"
          className="flex-shrink-0 min-h-[44px] min-w-[44px] touch-manipulation"
          onClick={(e) => {
            e.stopPropagation();
            onModify();
          }}
          aria-label="Modifier le véhicule"
        >
          <Edit className="h-4 w-4 mr-1.5" />
          Modifier
        </Button>
      </div>
    </Card>
  );
}
