"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { ArrowLeft, ExternalLink, FileCheck, Share2, Shield, ShieldAlert, ShieldCheck, ClipboardCheck } from "lucide-react";
import { getScoreBadgeColor, calculateScoreWithInspection } from "@/lib/reliabilityEngine";
import { getInspectionScore } from "@/lib/inspectionPoints";
import { estimateCarteGriseCost } from "@/services/occasionService";
import { formatKilometrage } from "@/utils/formatters";
import { getShareText, handleShare } from "@/utils/share";
import type { OccasionCar } from "@/types/occasion";
import type { InspectionResult } from "@/types/inspection";
import { InspectionForm } from "./InspectionForm";
import { downloadInspectionPdf } from "@/lib/inspectionPdf";
import { toast } from "sonner";

const INSPECTION_STORAGE_KEY = (carId: string) => `occasion_inspection_${carId}`;

function loadInspectionResult(carId: string): InspectionResult {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(INSPECTION_STORAGE_KEY(carId));
    if (raw) return JSON.parse(raw) as InspectionResult;
  } catch {
    // ignore
  }
  return {};
}

function saveInspectionResult(carId: string, result: InspectionResult) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INSPECTION_STORAGE_KEY(carId), JSON.stringify(result));
  } catch {
    // ignore
  }
}

const HISTOVEC_URL = "https://histovec.interieur.gouv.fr/histovec/acheteur";

interface OccasionCarDetailProps {
  car: OccasionCar;
  onBack: () => void;
  isMobile?: boolean;
}

function formatPrice(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n) + " €";
}

export function OccasionCarDetail({ car, onBack, isMobile }: OccasionCarDetailProps) {
  const [inspectionResult, setInspectionResult] = useState<InspectionResult>(() => loadInspectionResult(car.id));
  useEffect(() => {
    saveInspectionResult(car.id, inspectionResult);
  }, [car.id, inspectionResult]);

  const { score: inspectionScore, hasUrgent } = useMemo(
    () => getInspectionScore(inspectionResult),
    [inspectionResult]
  );
  const hasInspectionData = useMemo(
    () => Object.keys(inspectionResult).length > 0,
    [inspectionResult]
  );
  const displayScore = useMemo(() => {
    const theoretical = car.reliability_score ?? 0;
    if (!hasInspectionData) return theoretical;
    return calculateScoreWithInspection(
      {
        engine_label: car.engine_label,
        engine_size: car.engine_size,
        year: car.year,
        mileage: car.mileage,
        is_first_hand: car.is_first_hand,
        maintenance_book: car.maintenance_book,
        is_france_origin: car.is_france_origin,
      },
      inspectionScore,
      hasUrgent
    );
  }, [car, hasInspectionData, inspectionScore, hasUrgent]);

  const score = displayScore;
  const color = getScoreBadgeColor(score);
  const carteGriseEstimate = car.power_cv ? estimateCarteGriseCost(car.power_cv) : null;
  const ScoreIcon = color === "green" ? ShieldCheck : color === "orange" ? ShieldAlert : Shield;
  const [sharing, setSharing] = useState(false);

  const onShare = async () => {
    if (sharing) return;
    setSharing(true);
    const text = getShareText(car.make, car.model, score);
    const url = typeof window !== "undefined" ? window.location.href : undefined;
    const ok = await handleShare(text, url);
    if (ok) toast.success("Partagé !");
    else toast.info("Lien copié dans le presse-papier");
    setSharing(false);
  };

  return (
    <div className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={onBack} className="gap-2 min-h-[44px] touch-manipulation touch-press active:scale-95 transition-transform duration-100">
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onShare}
          disabled={sharing}
          className="gap-2 min-h-[44px] touch-press active:scale-95 transition-transform duration-100"
        >
          <Share2 className="h-4 w-4" />
          Partager
        </Button>
      </div>
      <Card className="overflow-hidden border-white/10 bg-card/50">
        <CardHeader>
          <h1 className="text-xl sm:text-2xl font-bold">
            {car.make} {car.model}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {car.year} · {formatKilometrage(car.mileage)} km · {car.fuel}
            {car.transmission ? ` · ${car.transmission}` : ""}
          </p>
          <div className="flex flex-wrap gap-2 pt-2 items-center">
            {isMobile ? (
              <Badge
                className={`gap-1 ${
                  color === "green"
                    ? "bg-green-500/20 text-green-400"
                    : color === "orange"
                      ? "bg-orange-500/20 text-orange-400"
                      : "bg-red-500/20 text-red-400"
                }`}
              >
                <ScoreIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{score}</span>
              </Badge>
            ) : (
              <Badge
                className={
                  color === "green"
                    ? "bg-green-500/20 text-green-400"
                    : color === "orange"
                      ? "bg-orange-500/20 text-orange-400"
                      : "bg-red-500/20 text-red-400"
                }
              >
                Fiabilité {score}/100
              </Badge>
            )}
            {car.is_first_hand && <Badge variant="secondary">1ère main</Badge>}
            {car.maintenance_book && <Badge variant="secondary">Carnet à jour</Badge>}
          </div>
        </CardHeader>
        <Tabs defaultValue="fiche" className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-4 min-h-[44px]">
            <TabsTrigger value="fiche" className="gap-2">
              <FileCheck className="h-4 w-4" />
              Fiche
            </TabsTrigger>
            <TabsTrigger value="inspection" className="gap-2">
              <ClipboardCheck className="h-4 w-4" />
              Rapport d&apos;Inspection
            </TabsTrigger>
          </TabsList>
          <TabsContent value="fiche" className="mt-0">
        <CardContent className="space-y-6">
          <p className="text-2xl font-bold text-primary">{formatPrice(car.price)}</p>
          {car.engine_label && (
            <p>
              <span className="text-muted-foreground">Moteur :</span> {car.engine_label}
            </p>
          )}
          {car.power_cv != null && (
            <p>
              <span className="text-muted-foreground">Puissance fiscale :</span> {car.power_cv} CV
            </p>
          )}
          {(car.city || car.zip_code) && (
            <p>
              <span className="text-muted-foreground">Lieu :</span> {[car.city, car.zip_code].filter(Boolean).join(" ")}
            </p>
          )}

          <div className="rounded-lg border border-white/10 p-4 space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              HistoVec – Rapport d’historique
            </h3>
            <p className="text-sm text-muted-foreground">
              Demandez au vendeur le rapport HistoVec pour vérifier l’historique du véhicule (vol, rappels, etc.).
            </p>
            <Button asChild variant="outline" className="gap-2">
              <a href={HISTOVEC_URL} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                Ouvrir HistoVec
              </a>
            </Button>
          </div>

          {carteGriseEstimate != null && (
            <div className="rounded-lg border border-white/10 p-4">
              <h3 className="font-semibold mb-2">Estimation carte grise</h3>
              <p className="text-sm text-muted-foreground">
                Environ <strong>{formatPrice(carteGriseEstimate)}</strong> (base ~45 €/CV, selon région).
              </p>
            </div>
          )}
            </CardContent>
          </TabsContent>
          <TabsContent value="inspection" className="mt-0">
            <CardContent className="pt-0 space-y-4">
              <InspectionForm
                result={inspectionResult}
                onChange={setInspectionResult}
                isMobile={isMobile}
              />
              <Button
                variant="outline"
                className="w-full gap-2 min-h-[44px]"
                onClick={() => {
                  downloadInspectionPdf(car, inspectionResult);
                  toast.success("Rapport PDF téléchargé");
                }}
              >
                <FileCheck className="h-4 w-4" />
                Générer rapport PDF (imprimer / envoyer par mail)
              </Button>
            </CardContent>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
