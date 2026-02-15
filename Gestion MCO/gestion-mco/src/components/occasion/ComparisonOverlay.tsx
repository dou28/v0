"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react"; // AnimatePresence pour le bloc négociation
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { X, Award, AlertTriangle, FileText } from "lucide-react";
import { getScoreBadgeColor } from "@/lib/reliabilityEngine";
import {
  getComparisonVerdict,
  getAttentionPoints,
  getEngineBadgeVariant,
  getKmPerYear,
  getNegotiationArguments,
} from "@/lib/comparisonVerdict";
import { estimateCarteGriseCost } from "@/services/occasionService";
import { formatKilometrage } from "@/utils/formatters";
import type { OccasionCar } from "@/types/occasion";

function formatNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

interface ComparisonOverlayProps {
  carA: OccasionCar;
  carB: OccasionCar;
  priceDropA?: number | null;
  priceDropB?: number | null;
  onClose: () => void;
  isMobile?: boolean;
}

export function ComparisonOverlay({
  carA,
  carB,
  priceDropA,
  priceDropB,
  onClose,
  isMobile,
}: ComparisonOverlayProps) {
  const [negotiationText, setNegotiationText] = useState<string | null>(null);

  const verdict = getComparisonVerdict(carA, carB);
  const scoreA = carA.reliability_score ?? 0;
  const scoreB = carB.reliability_score ?? 0;
  const colorA = getScoreBadgeColor(scoreA);
  const colorB = getScoreBadgeColor(scoreB);
  const kmPerYearA = getKmPerYear(carA);
  const kmPerYearB = getKmPerYear(carB);
  const carteGriseA = carA.power_cv ? estimateCarteGriseCost(carA.power_cv) : null;
  const carteGriseB = carB.power_cv ? estimateCarteGriseCost(carB.power_cv) : null;
  const engineA = carA.engine_label || carA.engine_size || "—";
  const engineB = carB.engine_label || carB.engine_size || "—";
  const variantA = getEngineBadgeVariant(engineA);
  const variantB = getEngineBadgeVariant(engineB);
  const pointsA = getAttentionPoints(carA);
  const pointsB = getAttentionPoints(carB);

  const labelA = `${carA.make} ${carA.model}`;
  const labelB = `${carB.make} ${carB.model}`;

  const generatedNegotiation = useMemo(() => {
    const textA = getNegotiationArguments(carA, labelA);
    const textB = getNegotiationArguments(carB, labelB);
    return [textA, textB].join("\n\n");
  }, [carA, carB, labelA, labelB]);

  const handleGenerateNegotiation = () => {
    setNegotiationText(generatedNegotiation);
  };

  const rows: { label: string; cellA: React.ReactNode; cellB: React.ReactNode }[] = [
    {
      label: "Score de fiabilité",
      cellA: (
        <div className="space-y-1">
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                colorA === "green" ? "bg-green-500" : colorA === "orange" ? "bg-orange-500" : "bg-red-500"
              }`}
              style={{ width: `${scoreA}%` }}
            />
          </div>
          <span className="text-lg font-bold">{scoreA}/100</span>
        </div>
      ),
      cellB: (
        <div className="space-y-1">
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                colorB === "green" ? "bg-green-500" : colorB === "orange" ? "bg-orange-500" : "bg-red-500"
              }`}
              style={{ width: `${scoreB}%` }}
            />
          </div>
          <span className="text-lg font-bold">{scoreB}/100</span>
        </div>
      ),
    },
    {
      label: "Moteur",
      cellA: (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium truncate">{engineA}</span>
          {variantA !== "neutral" && (
            <Badge
              variant={variantA === "recommended" ? "default" : "destructive"}
              className={
                variantA === "recommended"
                  ? "bg-green-500/20 text-green-400 border-green-500/40 w-fit"
                  : "bg-red-500/20 text-red-400 border-red-500/40 w-fit"
              }
            >
              {variantA === "recommended" ? "Recommandé" : "Risqué"}
            </Badge>
          )}
        </div>
      ),
      cellB: (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium truncate">{engineB}</span>
          {variantB !== "neutral" && (
            <Badge
              variant={variantB === "recommended" ? "default" : "destructive"}
              className={
                variantB === "recommended"
                  ? "bg-green-500/20 text-green-400 border-green-500/40 w-fit"
                  : "bg-red-500/20 text-red-400 border-red-500/40 w-fit"
              }
            >
              {variantB === "recommended" ? "Recommandé" : "Risqué"}
            </Badge>
          )}
        </div>
      ),
    },
    {
      label: "Coût à l'usage",
      cellA: (
        <div className="space-y-1 text-sm">
          <p>Km annuel : {formatNumber(kmPerYearA)}</p>
          {carteGriseA != null && <p>Carte grise ~{formatNumber(carteGriseA)} €</p>}
        </div>
      ),
      cellB: (
        <div className="space-y-1 text-sm">
          <p>Km annuel : {formatNumber(kmPerYearB)}</p>
          {carteGriseB != null && <p>Carte grise ~{formatNumber(carteGriseB)} €</p>}
        </div>
      ),
    },
    {
      label: "Économie",
      cellA: (
        <p className="text-sm">
          {priceDropA != null && priceDropA > 0 ? `Baisse : −${formatNumber(priceDropA)} €` : "—"}
        </p>
      ),
      cellB: (
        <p className="text-sm">
          {priceDropB != null && priceDropB > 0 ? `Baisse : −${formatNumber(priceDropB)} €` : "—"}
        </p>
      ),
    },
    {
      label: "Points d'attention",
      cellA: (
        <ul className="text-sm text-muted-foreground space-y-1">
          {pointsA.length === 0 ? <li>—</li> : pointsA.map((p, i) => <li key={i}>• {p}</li>)}
        </ul>
      ),
      cellB: (
        <ul className="text-sm text-muted-foreground space-y-1">
          {pointsB.length === 0 ? <li>—</li> : pointsB.map((p, i) => <li key={i}>• {p}</li>)}
        </ul>
      ),
    },
  ];

  return (
    <motion.div
        className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex flex-col overflow-hidden"
        initial={{ opacity: 0, y: "100%" }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: "20%" }}
        transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
      >
        {/* Sticky header : noms véhicules + bouton fermer */}
        <div
          className="sticky top-0 z-20 border-b border-white/10 bg-background/90 backdrop-blur-md px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          style={{ paddingTop: "calc(0.75rem + var(--safe-area-inset-top))" }}
        >
          <div className="grid grid-cols-2 gap-4 flex-1 min-w-0 w-full sm:max-w-2xl">
            <div className="min-w-0">
              {verdict.expertChoice === "a" && (
                <Badge className="mb-1 gap-1 bg-amber-500/20 text-amber-400 border-amber-500/40">
                  <Award className="h-3 w-3" />
                  Le choix de l&apos;expert
                </Badge>
              )}
              <p className="font-semibold truncate">{labelA}</p>
              <p className="text-xs text-muted-foreground">
                {carA.year} · {formatKilometrage(carA.mileage)} km
              </p>
            </div>
            <div className="min-w-0">
              {verdict.expertChoice === "b" && (
                <Badge className="mb-1 gap-1 bg-amber-500/20 text-amber-400 border-amber-500/40">
                  <Award className="h-3 w-3" />
                  Le choix de l&apos;expert
                </Badge>
              )}
              <p className="font-semibold truncate">{labelB}</p>
              <p className="text-xs text-muted-foreground">
                {carB.year} · {formatKilometrage(carB.mileage)} km
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="shrink-0 touch-press active:scale-95 transition-transform duration-100"
            style={{ marginBottom: "var(--safe-area-inset-bottom)" }}
          >
            <X className="h-4 w-4 mr-1" />
            Fermer le comparateur
          </Button>
        </div>

        {/* Contenu scrollable : tableau avec colonne libellés sticky sur mobile */}
        <div
          className="flex-1 overflow-y-auto overflow-x-auto min-w-0"
          style={{ paddingBottom: "calc(1rem + var(--safe-area-inset-bottom))" }}
        >
          <div className={isMobile ? "min-w-[min(640px,100%)] p-4" : "max-w-4xl mx-auto p-4"}>
            <Card className="border-white/10 bg-card/50 overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th
                          className={
                            isMobile
                              ? "sticky left-0 z-10 bg-card/95 backdrop-blur py-3 px-4 text-sm font-medium text-muted-foreground min-w-[140px]"
                              : "py-3 px-4 text-sm font-medium text-muted-foreground w-[180px]"
                          }
                        >
                          Critère
                        </th>
                        <th className="py-3 px-4 text-sm font-medium min-w-[140px]">{labelA}</th>
                        <th className="py-3 px-4 text-sm font-medium min-w-[140px]">{labelB}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, idx) => (
                        <tr key={idx} className="border-b border-white/5">
                          <td
                            className={
                              isMobile
                                ? "sticky left-0 z-10 bg-card/95 backdrop-blur py-3 px-4 text-sm font-medium text-muted-foreground align-top"
                                : "py-3 px-4 text-sm font-medium text-muted-foreground align-top"
                            }
                          >
                            {row.label}
                          </td>
                          <td className="py-3 px-4 align-top">{row.cellA}</td>
                          <td className="py-3 px-4 align-top">{row.cellB}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Bouton Générer Arguments de Négociation */}
                <div className="p-4 border-t border-white/10">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleGenerateNegotiation}
                    className="w-full sm:w-auto gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    Générer Arguments de Négociation
                  </Button>
                  <AnimatePresence mode="wait">
                    {negotiationText && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 p-3 rounded-lg bg-muted/50 text-sm whitespace-pre-wrap"
                      >
                        {negotiationText}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
    </motion.div>
  );
}
