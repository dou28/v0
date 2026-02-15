/**
 * Comparateur de fiabilité : verdict et points d'attention pour 2 véhicules.
 */
import type { OccasionCar } from "@/types/occasion";
import { getScoreBadgeColor } from "./reliabilityEngine";

const MOTORS_CRITICAL = ["1.2 PureTech", "1.5 BlueHDi"];
const MOTORS_BONUS = ["2.0 dCi", "2.0 BlueHDi", "2.0 TDI", "B47", "OM654", "2.2 CRDi"];

function getKmPerYear(car: OccasionCar): number {
  const age = Math.max(1, new Date().getFullYear() - car.year);
  return Math.round(car.mileage / age);
}

function isRiskyEngine(engine: string): boolean {
  return MOTORS_CRITICAL.some((m) => engine.includes(m));
}

function isRecommendedEngine(engine: string): boolean {
  return MOTORS_BONUS.some((m) => engine.includes(m));
}

/**
 * Retourne les points d'attention (malus) pour un véhicule.
 */
export function getAttentionPoints(car: OccasionCar): string[] {
  const points: string[] = [];
  const engine = (car.engine_label || car.engine_size || "").trim();
  const kmPerYear = getKmPerYear(car);

  if (kmPerYear < 8_000 && car.fuel?.toLowerCase().includes("diesel")) {
    points.push("Risque FAP (usage < 8 000 km/an)");
  }
  if (engine && isRiskyEngine(engine)) {
    if (engine.includes("1.5 BlueHDi") && car.year >= 2023) {
      // ok
    } else {
      points.push("Moteur à risque connu");
    }
  }
  if (!car.is_first_hand) {
    points.push("Véhicule multi-propriétaires");
  }
  if (!car.maintenance_book) {
    points.push("Carnet d'entretien non vérifié");
  }
  if (car.is_france_origin === false) {
    points.push("Origine hors France");
  }
  return points;
}

export interface ComparisonVerdictResult {
  expertChoice: "a" | "b" | null;
  pointsA: string[];
  pointsB: string[];
}

const EXPERT_THRESHOLD = 15;

/**
 * Verdict de comparaison : choix expert si écart de score > 15.
 */
export function getComparisonVerdict(carA: OccasionCar, carB: OccasionCar): ComparisonVerdictResult {
  const scoreA = carA.reliability_score ?? 0;
  const scoreB = carB.reliability_score ?? 0;
  const diff = Math.abs(scoreA - scoreB);
  let expertChoice: "a" | "b" | null = null;
  if (diff > EXPERT_THRESHOLD) {
    expertChoice = scoreA > scoreB ? "a" : "b";
  }
  return {
    expertChoice,
    pointsA: getAttentionPoints(carA),
    pointsB: getAttentionPoints(carB),
  };
}

export function getEngineBadgeVariant(engine: string): "recommended" | "risky" | "neutral" {
  if (!engine.trim()) return "neutral";
  if (isRiskyEngine(engine)) return "risky";
  if (isRecommendedEngine(engine)) return "recommended";
  return "neutral";
}

export { getKmPerYear };

/** Estimation baisse de prix conseillée (€) selon le type de point d'attention */
const NEGOTIATION_ESTIMATES: Record<string, { min: number; max: number }> = {
  "Risque FAP (usage < 8 000 km/an)": { min: 500, max: 1500 },
  "Moteur à risque connu": { min: 300, max: 800 },
  "Véhicule multi-propriétaires": { min: 200, max: 500 },
  "Carnet d'entretien non vérifié": { min: 200, max: 600 },
  "Origine hors France": { min: 300, max: 700 },
};

/**
 * Génère un paragraphe d'arguments de négociation pour un véhicule à partir de ses points d'attention.
 * @param car Véhicule
 * @param vehicleLabel Libellé court (ex: "Véhicule A" ou "Peugeot 308")
 */
export function getNegotiationArguments(car: OccasionCar, vehicleLabel: string): string {
  const points = getAttentionPoints(car);
  if (points.length === 0) {
    return `${vehicleLabel} : aucun point d'attention majeur identifié. Négociation standard possible sur le prix affiché.`;
  }
  const parts: string[] = [];
  for (const p of points) {
    const est = NEGOTIATION_ESTIMATES[p];
    const amount = est
      ? `${est.min} à ${est.max} €`
      : "X €";
    parts.push(
      `Négociation conseillée (${vehicleLabel}) : ce véhicule présente ${p.toLowerCase()}. Prévoyez une révision spécifique ou une baisse de prix de ${amount}.`
    );
  }
  return parts.join(" ");
}
