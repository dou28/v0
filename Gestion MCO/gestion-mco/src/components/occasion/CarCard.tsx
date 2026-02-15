"use client";

import { useState } from "react";
import { Heart, Share2, Shield, ShieldAlert, ShieldCheck, GitCompare } from "lucide-react";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader } from "../ui/card";
import { Badge } from "../ui/badge";
import { getScoreBadgeColor } from "@/lib/reliabilityEngine";
import type { OccasionCar } from "@/types/occasion";
import { formatKilometrage } from "@/utils/formatters";
import { getShareText, handleShare } from "@/utils/share";
import { toast } from "sonner";

function formatNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

interface CarCardProps {
  car: OccasionCar;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onSelect: () => void;
  onCompare?: () => void;
  isSelectedForComparison?: boolean;
  priceDrop?: number | null;
  isMobile?: boolean;
}

export function CarCard({ car, isFavorite, onToggleFavorite, onSelect, onCompare, isSelectedForComparison, priceDrop, isMobile }: CarCardProps) {
  const score = car.reliability_score ?? 0;
  const color = getScoreBadgeColor(score);
  const ScoreIcon = color === "green" ? ShieldCheck : color === "orange" ? ShieldAlert : Shield;
  const [sharing, setSharing] = useState(false);

  const handleShareClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sharing) return;
    setSharing(true);
    const text = getShareText(car.make, car.model, score);
    const ok = await handleShare(text);
    if (ok) toast.success("Partagé !");
    else toast.info("Lien copié dans le presse-papier");
    setSharing(false);
  };

  return (
    <Card
      className="overflow-hidden border-white/10 bg-card/50 hover:border-primary/30 transition-transform duration-100 cursor-pointer touch-manipulation min-h-[44px] touch-press active:scale-[0.95]"
      onClick={onSelect}
    >
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-base sm:text-lg truncate">
            {car.make} {car.model}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">
            {car.year} · {formatKilometrage(car.mileage)} km · {car.fuel}
            {car.transmission ? ` · ${car.transmission}` : ""}
          </p>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="min-w-[44px] min-h-[44px] touch-press active:scale-95 transition-transform duration-100"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
          >
            <Heart
              className={`h-5 w-5 ${isFavorite ? "fill-red-500 text-red-500" : "text-muted-foreground"}`}
            />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="min-w-[44px] min-h-[44px] touch-press active:scale-95 transition-transform duration-100"
            onClick={handleShareClick}
            disabled={sharing}
          >
            <Share2 className="h-5 w-5 text-muted-foreground" />
          </Button>
          {isFavorite && onCompare && (
            <Button
              variant={isSelectedForComparison ? "secondary" : "ghost"}
              size="icon"
              className="min-w-[44px] min-h-[44px] touch-press active:scale-95 transition-transform duration-100"
              onClick={(e) => {
                e.stopPropagation();
                onCompare();
              }}
              title="Comparer"
            >
              <GitCompare className={`h-5 w-5 ${isSelectedForComparison ? "text-primary" : "text-muted-foreground"}`} />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap gap-2 items-center">
          {isMobile ? (
            <Badge
              variant="secondary"
              className={`gap-1 ${
                color === "green"
                  ? "bg-green-500/20 text-green-400 border-green-500/40"
                  : color === "orange"
                    ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                    : "bg-red-500/20 text-red-400 border-red-500/40"
              }`}
            >
              <ScoreIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{score}</span>
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              className={
                color === "green"
                  ? "bg-green-500/20 text-green-400 border-green-500/40"
                  : color === "orange"
                    ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                    : "bg-red-500/20 text-red-400 border-red-500/40"
              }
            >
              Fiabilité {score}/100
            </Badge>
          )}
          {priceDrop != null && priceDrop > 0 && (
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
              −{formatNumber(priceDrop)} €
            </Badge>
          )}
        </div>
        <p className="text-lg sm:text-xl font-bold text-primary">
          {formatNumber(car.price)} €
        </p>
      </CardContent>
    </Card>
  );
}
