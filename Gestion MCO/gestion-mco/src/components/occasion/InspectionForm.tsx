"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { Card, CardContent, CardHeader } from "../ui/card";
import { Badge } from "../ui/badge";
import {
  INSPECTION_SECTIONS,
  INSPECTION_POINTS,
  getInspectionScore,
  type InspectionSectionId,
} from "@/lib/inspectionPoints";
import type { InspectionResult, InspectionPointStatus } from "@/types/inspection";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

interface InspectionFormProps {
  result: InspectionResult;
  onChange: (result: InspectionResult) => void;
  isMobile?: boolean;
}

const STATUS_OPTIONS: { value: InspectionPointStatus; label: string; Icon: typeof CheckCircle2 }[] = [
  { value: "validated", label: "Validé", Icon: CheckCircle2 },
  { value: "to_watch", label: "À surveiller", Icon: AlertTriangle },
  { value: "urgent", label: "Urgent", Icon: XCircle },
];

function PointRow({
  pointId,
  label,
  value,
  onChange,
}: {
  pointId: string;
  label: string;
  value: InspectionPointStatus | undefined;
  onChange: (id: string, status: InspectionPointStatus) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-white/5 last:border-0">
      <span className="text-sm flex-1 min-w-0">{label}</span>
      <div className="flex gap-1 shrink-0">
        {STATUS_OPTIONS.map(({ value: opt, label: optLabel, Icon }) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(pointId, opt)}
            className={`
              min-h-[44px] min-w-[44px] rounded-lg border flex items-center justify-center transition-colors touch-manipulation
              ${value === opt
                ? opt === "validated"
                  ? "bg-green-500/20 border-green-500/50 text-green-400"
                  : opt === "to_watch"
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-400"
                    : "bg-red-500/20 border-red-500/50 text-red-400"
                : "bg-muted/30 border-white/10 text-muted-foreground hover:bg-muted/50"}
            `}
            title={optLabel}
            aria-label={`${label} : ${optLabel}`}
          >
            <Icon className="h-5 w-5" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function InspectionForm({ result, onChange, isMobile }: InspectionFormProps) {
  const { score, hasUrgent } = useMemo(() => getInspectionScore(result), [result]);
  const filledCount = useMemo(
    () => INSPECTION_POINTS.filter((p) => result[p.id]).length,
    [result]
  );

  const handlePointChange = (pointId: string, status: InspectionPointStatus) => {
    onChange({ ...result, [pointId]: status });
  };

  const pointsBySection = useMemo(() => {
    const map: Record<InspectionSectionId, typeof INSPECTION_POINTS> = {
      moteur: [],
      trains_roulants: [],
      carrosserie: [],
      electricite: [],
      habitacle: [],
      essai_routier: [],
    };
    for (const p of INSPECTION_POINTS) {
      map[p.section].push(p);
    }
    return map;
  }, []);

  return (
    <div className="space-y-6">
      {/* Barre de progression (mobile) */}
      {isMobile && (
        <Card className="border-white/10 bg-card/50">
          <CardContent className="pt-4">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Avancement inspection</span>
              <span>
                {filledCount} / {INSPECTION_POINTS.length} points
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${hasUrgent ? "bg-red-500" : "bg-primary"}`}
                initial={{ width: 0 }}
                animate={{ width: `${(filledCount / INSPECTION_POINTS.length) * 100}%` }}
                transition={{ type: "tween", duration: 0.3 }}
              />
            </div>
            <div className="flex justify-between mt-2">
              <Badge
                variant="secondary"
                className={
                  hasUrgent
                    ? "bg-red-500/20 text-red-400"
                    : score >= 70
                      ? "bg-green-500/20 text-green-400"
                      : score >= 40
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-muted"
                }
              >
                Score inspection : {score}/100
              </Badge>
              {hasUrgent && (
                <Badge variant="destructive" className="bg-red-500/20 text-red-400">
                  Point(s) urgent(s)
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {INSPECTION_SECTIONS.map((section) => {
        const points = pointsBySection[section.id];
        if (points.length === 0) return null;
        return (
          <Card key={section.id} className="border-white/10 bg-card/50 overflow-hidden">
            <CardHeader className="py-3 px-4 border-b border-white/10">
              <h3 className="text-base font-semibold">{section.label}</h3>
              <p className="text-xs text-muted-foreground">
                {points.filter((p) => result[p.id]).length} / {points.length} renseignés
              </p>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-0">
                {points.map((p) => (
                  <PointRow
                    key={p.id}
                    pointId={p.id}
                    label={p.label}
                    value={result[p.id]}
                    onChange={handlePointChange}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      {!isMobile && (
        <div className="flex flex-wrap gap-2">
          <Badge
            variant="secondary"
            className={
              hasUrgent
                ? "bg-red-500/20 text-red-400"
                : score >= 70
                  ? "bg-green-500/20 text-green-400"
                  : score >= 40
                    ? "bg-amber-500/20 text-amber-400"
                    : "bg-muted"
            }
          >
            Score inspection : {score}/100
          </Badge>
          {hasUrgent && (
            <Badge variant="destructive" className="bg-red-500/20 text-red-400">
              Au moins un point urgent → score global plafonné &lt; 40
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
