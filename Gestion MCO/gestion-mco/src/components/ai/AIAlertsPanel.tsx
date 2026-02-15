/**
 * Alertes IA - Notifications automatiques pour le Dashboard
 * Affiche : fin de crédit proche, kilométrage anormal (révision/vidange dépassée)
 */

import { useMemo } from "react";
import { Card } from "../ui/card";
import { AlertTriangle, CreditCard, Gauge } from "lucide-react";
import { formatDateFr, formatKilometrage } from "@/utils/formatters";
import type { Vehicle } from "@/contexts/DataContext";

const JOURS_ALERTE_CREDIT = 90;

export interface AIAlertItem {
  id: string;
  type: "credit_end_soon" | "revision_overdue" | "vidange_overdue";
  severity: "warning" | "danger";
  title: string;
  description: string;
  vehicleImmat?: string;
  vehicleMarqueModele?: string;
  extra?: string;
}

interface AIAlertsPanelProps {
  vehicles: Vehicle[];
  className?: string;
}

export function AIAlertsPanel({ vehicles, className = "" }: AIAlertsPanelProps) {
  const alerts = useMemo((): AIAlertItem[] => {
    const list: AIAlertItem[] = [];
    const now = new Date();

    for (const v of vehicles) {
      // Fin de crédit proche
      if (v.hasCredit && v.creditEndDate) {
        try {
          const endDate = new Date(v.creditEndDate);
          const diffDays = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays <= JOURS_ALERTE_CREDIT && diffDays > 0) {
            list.push({
              id: `credit-${v.id}`,
              type: "credit_end_soon",
              severity: diffDays <= 30 ? "danger" : "warning",
              title: "Fin de crédit proche",
              description: `Crédit se terminant dans ${diffDays} jour${diffDays > 1 ? "s" : ""}.`,
              vehicleImmat: v.immatriculation,
              vehicleMarqueModele: `${v.marque} ${v.modele}`,
              extra: formatDateFr(v.creditEndDate),
            });
          } else if (diffDays <= 0) {
            list.push({
              id: `credit-expired-${v.id}`,
              type: "credit_end_soon",
              severity: "danger",
              title: "Crédit terminé",
              description: "Date de fin de crédit dépassée.",
              vehicleImmat: v.immatriculation,
              vehicleMarqueModele: `${v.marque} ${v.modele}`,
              extra: formatDateFr(v.creditEndDate),
            });
          }
        } catch {
          // ignore invalid date
        }
      }

      // Révision dépassée (km actuel >= derniere_revision_km + intervalle)
      const kmActuel = Number(v.kmActuel ?? v.km ?? 0) || 0;
      const derniereRevision = Number(v.derniere_revision_km ?? 0) || 0;
      const intervalleRevision = Number(v.intervalle_revision_km ?? 0) || 15000;
      const seuilRevision = derniereRevision + intervalleRevision;
      if (intervalleRevision > 0 && kmActuel >= seuilRevision) {
        list.push({
          id: `revision-${v.id}`,
          type: "revision_overdue",
          severity: kmActuel > seuilRevision + 5000 ? "danger" : "warning",
          title: "Révision dépassée",
          description: `Kilométrage actuel (${formatKilometrage(kmActuel)}) dépasse le seuil de révision (${formatKilometrage(seuilRevision)}).`,
          vehicleImmat: v.immatriculation,
          vehicleMarqueModele: `${v.marque} ${v.modele}`,
        });
      }

      // Vidange dépassée
      const derniereVidange = Number(v.derniere_vidange_km ?? 0) || 0;
      const intervalleVidange = Number(v.intervalle_vidange_km ?? 0) || 15000;
      const seuilVidange = derniereVidange + intervalleVidange;
      if (intervalleVidange > 0 && kmActuel >= seuilVidange) {
        list.push({
          id: `vidange-${v.id}`,
          type: "vidange_overdue",
          severity: kmActuel > seuilVidange + 3000 ? "danger" : "warning",
          title: "Vidange dépassée",
          description: `Kilométrage actuel (${formatKilometrage(kmActuel)}) dépasse le seuil de vidange (${formatKilometrage(seuilVidange)}).`,
          vehicleImmat: v.immatriculation,
          vehicleMarqueModele: `${v.marque} ${v.modele}`,
        });
      }
    }

    return list.slice(0, 10);
  }, [vehicles]);

  if (alerts.length === 0) return null;

  return (
    <div className={className}>
      <h3 className="text-xl font-bold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent mb-3 flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden />
        Alertes IA
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {alerts.map((alert) => (
          <Card
            key={alert.id}
            className={`p-4 backdrop-blur-xl border ${
              alert.severity === "danger"
                ? "bg-red-500/10 border-red-500/30"
                : "bg-amber-500/10 border-amber-500/30"
            }`}
          >
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                {alert.type === "credit_end_soon" ? (
                  <CreditCard className="h-5 w-5 text-amber-500" aria-hidden />
                ) : (
                  <Gauge className="h-5 w-5 text-orange-500" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm">{alert.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                {(alert.vehicleImmat || alert.vehicleMarqueModele) && (
                  <p className="text-xs mt-1 font-medium">
                    {alert.vehicleMarqueModele}
                    {alert.vehicleImmat && ` · ${alert.vehicleImmat}`}
                  </p>
                )}
                {alert.extra && (
                  <p className="text-xs text-muted-foreground mt-0.5">{alert.extra}</p>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
