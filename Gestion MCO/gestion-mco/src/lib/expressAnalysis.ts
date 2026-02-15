/**
 * Extraction des données clés depuis un texte d'annonce (ou description) pour l'Analyse Express.
 * Utilisé pour calculer le score de fiabilité sans saisie manuelle.
 */

export interface ExtractedAdData {
  year?: number;
  mileage?: number;
  engine_label?: string;
  make?: string;
  model?: string;
  price?: number;
  is_first_hand?: boolean;
  maintenance_book?: boolean;
}

const YEAR_PATTERNS = [
  /\b(20\d{2})\b/,
  /\b(19\d{2})\b/,
  /année\s*[:\s]*(\d{4})/i,
  /modèle\s*[:\s]*(\d{4})/i,
  /(\d{4})\s*[-–]\s*modèle/i,
];

const KM_PATTERNS = [
  /(\d{1,3}(?:\s?\d{3})*)\s*km/i,
  /(\d+)\s*(\d{3})\s*km/i,
  /kilométrage\s*[:\s]*(\d[\d\s]*)/i,
  /(\d[\d\s]*)\s*km\s*compteur/i,
];

const ENGINE_PATTERNS = [
  /moteur\s*[:\s]*([^\n.,]+?)(?:\n|\.|,|$)/i,
  /(\d\.\d\s*(?:dCi|BlueHDi|TDI|HDi|PureTech|TCe|CRDi|CDI))\b/i,
  /(2\.0\s*dCi|1\.5\s*dCi|1\.6\s*dCi|2\.0\s*BlueHDi|1\.2\s*PureTech|B47|OM654)/i,
];

const PRICE_PATTERNS = [
  /(\d{1,3}(?:\s?\d{3})*)\s*€/,
  /prix\s*[:\s]*(\d[\d\s]*)/i,
  /(\d+)\s*euros?/i,
];

const MAKES = [
  "Renault", "Peugeot", "Citroën", "Citroen", "Volkswagen", "VW", "Audi", "BMW", "Mercedes",
  "Ford", "Opel", "Toyota", "Nissan", "Dacia", "Fiat", "Hyundai", "Kia", "Skoda", "Seat",
];

/** Parse un nombre français (espaces comme séparateurs de milliers). */
function parseFrenchNumber(s: string): number {
  const cleaned = String(s).replace(/\s/g, "");
  return parseInt(cleaned, 10) || 0;
}

/** Extrait la première année plausible (1990–2030). */
function extractYear(text: string): number | undefined {
  for (const re of YEAR_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const y = parseInt(m[1].replace(/\s/g, ""), 10);
      if (y >= 1990 && y <= 2030) return y;
    }
  }
  return undefined;
}

/** Extrait le kilométrage. */
function extractMileage(text: string): number | undefined {
  for (const re of KM_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const raw = m[1].replace(/\s/g, "") || (m[1] + m[2]).replace(/\s/g, "");
      const km = parseInt(raw, 10);
      if (km >= 0 && km <= 9999999) return km;
    }
  }
  return undefined;
}

/** Extrait le libellé moteur. */
function extractEngine(text: string): string | undefined {
  for (const re of ENGINE_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const label = m[1].trim();
      if (label.length >= 2 && label.length <= 80) return label;
    }
  }
  return undefined;
}

/** Extrait le prix en euros. */
function extractPrice(text: string): number | undefined {
  for (const re of PRICE_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const p = parseFrenchNumber(m[1]);
      if (p >= 0 && p <= 9999999) return p;
    }
  }
  return undefined;
}

/** Extrait marque/modèle (heuristique : premiers mots connus ou "X Y" après "Renault" etc.). */
function extractMakeModel(text: string): { make?: string; model?: string } {
  const upper = text.toUpperCase();
  for (const make of MAKES) {
    const idx = upper.indexOf(make.toUpperCase());
    if (idx !== -1) {
      const after = text.slice(idx + make.length).trim();
      const rest = after.split(/\s+/).slice(0, 3).join(" ");
      const model = rest.replace(/[^\w\s-]/g, "").trim() || undefined;
      return { make, model: model || "—" };
    }
  }
  const firstLine = text.split(/\n/)[0]?.trim() || "";
  const parts = firstLine.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return { make: parts[0], model: parts.slice(1, 3).join(" ") };
  }
  return {};
}

function extractBooleans(text: string): { is_first_hand?: boolean; maintenance_book?: boolean } {
  const t = text.toLowerCase();
  const is_first_hand = /\b1\s*ère?\s*main\b|\bpremière?\s*main\b|\bfirst\s*hand\b/i.test(t);
  const maintenance_book = /\bcarnet\s*(?:à\s*jour|entretien)?\b|\bhistorique\s*entretien\b/i.test(t);
  return { is_first_hand: is_first_hand || undefined, maintenance_book: maintenance_book || undefined };
}

/**
 * Extrait les données clés d'un texte d'annonce (description ou lien ignoré pour l'instant).
 * @param input - Texte descriptif collé par l'utilisateur (ou contenu brut)
 * @returns Données extraites pour le moteur de fiabilité
 */
export function extractFromAdText(input: string): ExtractedAdData {
  const text = input.trim();
  if (!text) return {};

  const year = extractYear(text);
  const mileage = extractMileage(text);
  const engine_label = extractEngine(text);
  const price = extractPrice(text);
  const { make, model } = extractMakeModel(text);
  const { is_first_hand, maintenance_book } = extractBooleans(text);

  return {
    year,
    mileage,
    engine_label,
    make,
    model,
    price,
    is_first_hand,
    maintenance_book,
  };
}
