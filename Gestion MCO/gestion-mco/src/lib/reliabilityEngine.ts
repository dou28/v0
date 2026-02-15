/**
 * Moteur de score de fiabilité pour véhicules d'occasion (Diesel France).
 * Score sur 100 : moteurs éprouvés, usage km annuel, 1ère main, carnet, origine.
 */

export interface CarForScore {
  engine_label?: string | null;
  engine_size?: string | null;
  year: number;
  mileage: number;
  is_first_hand?: boolean | null;
  maintenance_book?: boolean | null;
  is_france_origin?: boolean | null;
}

const MOTORS_BONUS = [
  '2.0 dCi',
  '2.0 BlueHDi 150',
  '2.0 BlueHDi 180',
  '2.0 TDI',
  'B47',
  'OM654',
  '2.2 CRDi',
];

const MOTORS_CRITICAL_MALUS = ['1.2 PureTech', '1.5 BlueHDi'];

/**
 * Calcule le score de fiabilité (0–100) pour un véhicule.
 * @param car - Données du véhicule (moteur, année, km, 1ère main, carnet, origine)
 * @returns Score entre 0 et 100
 */
export function calculateScore(car: CarForScore): number {
  const engine = (car.engine_label || car.engine_size || '').trim();
  let score = 50; // base

  // 1. Bonus moteur (+25)
  if (MOTORS_BONUS.some((m) => engine.includes(m))) {
    score += 25;
  }

  // 2. Malus critique (-45)
  if (MOTORS_CRITICAL_MALUS.some((m) => engine.includes(m))) {
    if (engine.includes('1.5 BlueHDi') && car.year >= 2023) {
      // pas de malus si 2023+
    } else {
      score -= 45;
    }
  }

  // 3. Usage Diesel : km annuel
  const age = Math.max(1, new Date().getFullYear() - car.year);
  const kmPerYear = car.mileage / age;
  if (kmPerYear >= 15_000 && kmPerYear <= 25_000) {
    score += 15;
  } else if (kmPerYear < 8_000) {
    score -= 25;
  }

  // 4. Historique
  if (car.is_first_hand) score += 10;
  if (car.maintenance_book) score += 10;

  // 5. Origine France
  if (car.is_france_origin === false) score -= 15;

  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Score final combiné : 50 % théorique (moteur/année/km) + 50 % inspection (90 points).
 * Si au moins un point "Urgent" en inspection, le score global est plafonné à 39.
 * @param car - Données véhicule pour le score théorique
 * @param inspectionScore - Score d'inspection 0–100 (si absent, pas de pondération inspection)
 * @param hasUrgent - True si au moins un point urgent coché
 */
export function calculateScoreWithInspection(
  car: CarForScore,
  inspectionScore: number | null,
  hasUrgent: boolean
): number {
  const theoretical = calculateScore(car);
  if (inspectionScore == null) return theoretical;
  let combined = Math.round(0.5 * theoretical + 0.5 * inspectionScore);
  if (hasUrgent) combined = Math.min(combined, 39);
  return Math.max(0, Math.min(100, combined));
}

export function getScoreBadgeColor(score: number): 'green' | 'orange' | 'red' {
  if (score > 80) return 'green';
  if (score >= 60) return 'orange';
  return 'red';
}
