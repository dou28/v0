"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Wrench,
  FileText,
  ImageIcon,
  ExternalLink,
  Calendar,
  Settings,
  Disc,
  CircleDot,
  Cpu,
  Car,
  Gauge,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";
import { formatDateFr, formatKilometrage, formatMontant } from "@/utils/formatters";

export interface FactureItem {
  id?: string;
  nom: string;
  fichier: string;
  type: string;
}

export interface InterventionItem {
  id: string;
  date: string;
  lieu: string;
  type: string;
  description: string;
  remarques?: string;
  cout: number;
  kilometrage?: number;
  vehiculeId: string;
  factures: FactureItem[];
  category?: string;
  garage_name?: string;
  facture_document_path?: string;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  entretien: Settings,
  reparation: Wrench,
  pneus: CircleDot,
  controle_technique: Gauge,
  mecanique: Wrench,
  freinage: Disc,
  liaison_au_sol: CircleDot,
  electronique: Cpu,
  carrosserie: Car,
  autre: HelpCircle,
};

function getCategoryIcon(category: string | undefined): LucideIcon {
  if (!category) return Wrench;
  return CATEGORY_ICONS[category] ?? Wrench;
}

function getCategoryLabel(category: string | undefined): string {
  const labels: Record<string, string> = {
    entretien: "Entretien",
    reparation: "Réparation",
    pneus: "Pneus",
    controle_technique: "Contrôle technique",
    mecanique: "Mécanique",
    freinage: "Freinage",
    liaison_au_sol: "Liaison au sol",
    electronique: "Électronique",
    carrosserie: "Carrosserie",
    autre: "Autre",
  };
  return category ? labels[category] ?? category : "Entretien";
}

interface VehicleMaintenanceHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleId: string;
  vehicleLabel: string;
  interventions: InterventionItem[];
  /** Appelé pour ouvrir le document facture (path Storage) ; le parent peut générer une URL signée */
  onOpenFactureDocument?: (storagePath: string) => void | Promise<void>;
}

export function VehicleMaintenanceHistory({
  open,
  onOpenChange,
  vehicleId,
  vehicleLabel,
  interventions,
  onOpenFactureDocument,
}: VehicleMaintenanceHistoryProps) {
  const list = interventions
    .filter((i) => (i.vehiculeId ?? (i as unknown as { vehicle_id?: string }).vehicle_id) === vehicleId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const openFacture = (f: FactureItem) => {
    if (!f.fichier) return;
    if (f.fichier.startsWith("http") || f.fichier.startsWith("data:")) {
      window.open(f.fichier, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Historique des entretiens
          </SheetTitle>
          <SheetDescription>
            {vehicleLabel} – travaux passés et factures
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-0">
          {list.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Aucun entretien enregistré pour ce véhicule.
            </p>
          ) : (
            <div className="relative timeline">
              {/* Ligne verticale de la timeline */}
              <div className="absolute left-5 top-2 bottom-2 w-px bg-border" aria-hidden />
              {list.map((intervention, index) => {
                const IconCategory = getCategoryIcon(intervention.category);
                const lieuOrGarage = intervention.garage_name ?? intervention.lieu;
                return (
                  <div key={intervention.id} className="relative flex gap-4 pb-6 last:pb-0">
                    <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-background bg-primary/10 text-primary shadow">
                      <IconCategory className="h-5 w-5" aria-hidden />
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <Card className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                {getCategoryLabel(intervention.category)}
                              </span>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4 shrink-0" />
                                {formatDateFr(intervention.date)}
                                {intervention.kilometrage != null && intervention.kilometrage > 0 && (
                                  <span> – {formatKilometrage(intervention.kilometrage)} km</span>
                                )}
                              </div>
                            </div>
                            <p className="font-medium">{intervention.type || "Entretien"}</p>
                            {(lieuOrGarage) && (
                              <p className="text-sm text-muted-foreground">{lieuOrGarage}</p>
                            )}
                          </div>
                          <p className="font-semibold text-primary whitespace-nowrap">
                            {formatMontant(intervention.cout ?? 0)}
                          </p>
                        </div>
                        {intervention.description && (
                          <p className="text-sm">{intervention.description}</p>
                        )}
                        {intervention.remarques && (
                          <p className="text-xs text-muted-foreground italic">{intervention.remarques}</p>
                        )}
                        {(intervention.factures?.length > 0 || intervention.facture_document_path) && (
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                            {intervention.facture_document_path && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                onClick={() => {
                                  const path = intervention.facture_document_path as string;
                                  if (path.startsWith("http")) {
                                    window.open(path, "_blank");
                                  } else if (onOpenFactureDocument) {
                                    onOpenFactureDocument(path);
                                  }
                                }}
                              >
                                <FileText className="h-4 w-4" />
                                <span className="truncate max-w-[140px]">Facture scannée</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </Button>
                            )}
                            {intervention.factures?.map((facture, idx) => (
                              <Button
                                key={facture.id ?? idx}
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                onClick={() => openFacture(facture)}
                              >
                                {facture.type === "pdf" || (facture.nom || "").toLowerCase().endsWith(".pdf") ? (
                                  <FileText className="h-4 w-4" />
                                ) : (
                                  <ImageIcon className="h-4 w-4" />
                                )}
                                <span className="truncate max-w-[140px]">
                                  {facture.nom || (facture.type === "pdf" ? "Facture PDF" : "Photo")}
                                </span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </Button>
                            ))}
                          </div>
                        )}
                      </Card>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
