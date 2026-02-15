/**
 * Alertes IA affichées sur le Dashboard :
 * - Fin de crédit proche (moins de 90 jours)
 * - Kilométrage anormal (révision dépassée ou proche)
 */

import { Bot, CreditCard, Gauge, AlertTriangle } from "lucide-react";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import type { Vehicle } from "@/contexts/DataContext";
import { getRevisionAlertLevel, getKmRestantsRevision } from "@/utils/maintenanceAlerts";
import { formatDateFr } from "@/utils/formatters";

const CREDIT_ALERT_DAYS = 90;

export interface AIAlertItem {
  id: string;
  type: "credit_end" | "km_anormal";
  severity: "warning" | "danger";
  title: string;
  description: string;
  vehicleImmat?: string;
  vehicleMarqueModele?: string;
}

function parseDate(s: string | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function daysUntil(date: Date): number {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Calcule les alertes IA à partir de la flotte.
 */
export function computeAIAlerts(vehicles: Vehicle[]): AIAlertItem[] {
  const alerts: AIAlertItem[] = [];

  for (const v of vehicles) {
    // Fin de crédit proche
    if (v.hasCredit && v.creditEndDate) {
      const endDate = parseDate(v.creditEndDate);
      if (endDate) {
        const days = daysUntil(endDate);
        if (days <= CREDIT_ALERT_DAYS && days >= -30) {
          alerts.push({
            id: `credit-${v.id}`,
            type: "credit_end",
            severity: days <= 30 ? "danger" : "warning",
            title: days <= 0 ? "Crédit terminé" : "Fin de crédit proche",
            description:
              days <= 0
                ? `Le crédit s'est terminé le ${formatDateFr(v.creditEndDate)}.`
                : `Fin prévue le ${formatDateFr(v.creditEndDate)} (${days} jours).`,
            vehicleImmat: v.immatriculation,
            vehicleMarqueModele: `${v.marque ?? ""} ${v.modele ?? ""}`.trim(),
          });
        }
      }
    }

    // Kilométrage anormal (révision dépassée ou proche)
    const level = getRevisionAlertLevel(v);
    if (level) {
      const kmRestants = getKmRestantsRevision(v);
      const desc =
        kmRestants != null && kmRestants < 0
          ? `Révision dépassée de ${Math.abs(kmRestants).toLocaleString("fr-FR")} km.`
          : level === "danger"
            ? "Révision dépassée."
            : "Révision proche (moins de 1 000 km).";
      alerts.push({
        id: `km-${v.id}`,
        type: "km_anormal",
        severity: level,
        title: level === "danger" ? "Révision dépassée" : "Révision proche",
        description: desc,
        vehicleImmat: v.immatriculation,
        vehicleMarqueModele: `${v.marque ?? ""} ${v.modele ?? ""}`.trim(),
      });
    }
  }

  return alerts.slice(0, 10);
}

interface AIAlertsDashboardProps {
  vehicles: Vehicle[];
}

export function AIAlertsDashboard({ vehicles }: AIAlertsDashboardProps) {
  const alerts = computeAIAlerts(vehicles);
  if (alerts.length === 0) return null;

  return (
    <Card className="p-4 bg-gradient-to-br from-violet-500/10 to-indigo-600/10 border-violet-500/20">
      <div className="flex items-center gap-2 mb-3">
        <Bot className="h-5 w-5 text-violet-400" aria-hidden />
        <h3 className="font-semibold text-violet-200">Alertes IA</h3>
        <Badge variant="secondary" className="bg-violet-500/20 text-violet-200">
          {alerts.length}
        </Badge>
      </div>
      <ul className="space-y-2">
        {alerts.map((a) => (
          <li
            key={a.id}
            className={`flex items-start gap-3 rounded-lg p-3 text-sm ${
              a.severity === "danger"
                ? "bg-red-500/10 border border-red-500/20"
                : "bg-amber-500/10 border border-amber-500/20"
            }`}
          >
            {a.type === "credit_end" ? (
              <CreditCard className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" aria-hidden />
            ) : (
              <Gauge className="h-4 w-4 mt-0.5 shrink-0 text-red-400" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-medium flex items-center gap-2">
                {a.title}
                {a.vehicleImmat && (
                  <span className="text-muted-foreground font-normal">
                    {a.vehicleImmat}
                    {a.vehicleMarqueModele ? ` · ${a.vehicleMarqueModele}` : ""}
                  </span>
                )}
              </p>
              <p className="text-muted-foreground mt-0.5">{a.description}</p>
            </div>
            {a.severity === "danger" && (
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" aria-hidden />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
