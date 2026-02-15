"use client";

import { useMemo } from "react";
import { Card } from "./ui/card";
import { FileText, CreditCard, Wrench } from "lucide-react";
import { formatMontant } from "@/utils/formatters";

interface VehicleWithTva {
  credit_tva?: number | null;
  creditTVA?: number | null;
  credit_amount_ht?: number | null;
}

interface InterventionWithTva {
  date: string;
  tva_amount?: number | null;
  amount_ht?: number | null;
  cout?: number | null;
}

interface TvaReportProps {
  vehicles: VehicleWithTva[];
  interventions: InterventionWithTva[];
}

/** Mois par mois : TVA crédits + TVA factures entretien = total à récupérer */
export function TvaReport({ vehicles, interventions }: TvaReportProps) {
  const byMonth = useMemo(() => {
    const map = new Map<
      string,
      { tvaCredits: number; tvaEntretien: number; countCredits: number; countEntretien: number }
    >();

    vehicles.forEach((v) => {
      const tva = Number(v.credit_tva ?? (v as { creditTVA?: number }).creditTVA ?? 0);
      if (tva <= 0) return;
      const key = "crédits"; // pas de date sur le crédit, on met en "crédits" ou on pourrait avoir une date de début
      const cur = map.get(key) ?? { tvaCredits: 0, tvaEntretien: 0, countCredits: 0, countEntretien: 0 };
      cur.tvaCredits += tva;
      cur.countCredits += 1;
      map.set(key, cur);
    });

    interventions.forEach((i) => {
      const date = i.date ? String(i.date).slice(0, 7) : "";
      if (!date) return;
      const tva = Number(i.tva_amount ?? 0);
      const cur = map.get(date) ?? { tvaCredits: 0, tvaEntretien: 0, countCredits: 0, countEntretien: 0 };
      cur.tvaEntretien += tva;
      cur.countEntretien += 1;
      map.set(date, cur);
    });

    return Array.from(map.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => (a.month === "crédits" ? -1 : b.month === "crédits" ? 1 : b.month.localeCompare(a.month)));
  }, [vehicles, interventions]);

  const totalCredits = byMonth.reduce((s, r) => s + r.tvaCredits, 0);
  const totalEntretien = byMonth.reduce((s, r) => s + r.tvaEntretien, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <FileText className="h-6 w-6" />
        <h2 className="text-xl font-semibold">Rapport de TVA</h2>
      </div>
      <p className="text-muted-foreground text-sm">
        TVA sur les crédits (crédit-bail) et TVA sur les factures d'entretien, par mois. Montant total à récupérer.
      </p>

      <Card className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CreditCard className="h-4 w-4" />
            <span>TVA crédits (total)</span>
          </div>
          <div className="font-semibold text-right">{formatMontant(totalCredits)} €</div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wrench className="h-4 w-4" />
            <span>TVA entretien (total)</span>
          </div>
          <div className="font-semibold text-right">{formatMontant(totalEntretien)} €</div>
        </div>
        <div className="border-t pt-4">
          <div className="flex justify-between font-semibold">
            <span>Total TVA à récupérer</span>
            <span>{formatMontant(totalCredits + totalEntretien)} €</span>
          </div>
        </div>
      </Card>

      <div className="space-y-2">
        <h3 className="font-medium">Détail par mois</h3>
        <div className="space-y-2">
          {byMonth.map((row) => (
            <Card key={row.month} className="p-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {row.month === "crédits" ? "TVA crédits (flotte)" : `${row.month.slice(0, 4)}-${row.month.slice(5)}`}
              </span>
              <div className="flex gap-4 text-sm">
                {row.tvaCredits > 0 && (
                  <span className="text-muted-foreground">
                    Crédits : {formatMontant(row.tvaCredits)} €
                  </span>
                )}
                {row.tvaEntretien > 0 && (
                  <span className="text-muted-foreground">
                    Entretien : {formatMontant(row.tvaEntretien)} €
                  </span>
                )}
                <span className="font-medium">
                  {formatMontant(row.tvaCredits + row.tvaEntretien)} €
                </span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
