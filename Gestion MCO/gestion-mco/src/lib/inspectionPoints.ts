/**
 * 90 points de contrôle Inspection Expert (6 sections).
 * Aligné avec une checklist type rapport d'inspection / Documents administratifs.
 */
import type { InspectionResult, InspectionPointStatus } from "@/types/inspection";

export type InspectionSectionId =
  | "moteur"
  | "trains_roulants"
  | "carrosserie"
  | "electricite"
  | "habitacle"
  | "essai_routier";

export interface InspectionPoint {
  id: string;
  label: string;
  section: InspectionSectionId;
}

export const INSPECTION_SECTIONS: { id: InspectionSectionId; label: string }[] = [
  { id: "moteur", label: "Moteur" },
  { id: "trains_roulants", label: "Trains roulants" },
  { id: "carrosserie", label: "Carrosserie" },
  { id: "electricite", label: "Électricité" },
  { id: "habitacle", label: "Habitacle" },
  { id: "essai_routier", label: "Essai routier" },
];

export const INSPECTION_POINTS: InspectionPoint[] = [
  // --- Moteur (15) ---
  { id: "m1", label: "Niveau d'huile moteur", section: "moteur" },
  { id: "m2", label: "Fuite huile moteur / carter", section: "moteur" },
  { id: "m3", label: "Courroie de distribution", section: "moteur" },
  { id: "m4", label: "Liquide de refroidissement", section: "moteur" },
  { id: "m5", label: "Fumée à l'échappement", section: "moteur" },
  { id: "m6", label: "Bruits anormaux moteur", section: "moteur" },
  { id: "m7", label: "Démarrage à froid / à chaud", section: "moteur" },
  { id: "m8", label: "Turbo (soufflerie, fuites)", section: "moteur" },
  { id: "m9", label: "FAP / AdBlue (si diesel)", section: "moteur" },
  { id: "m10", label: "Bougies / préchauffage", section: "moteur" },
  { id: "m11", label: "Filtre à air", section: "moteur" },
  { id: "m12", label: "Embrayage (si manuelle)", section: "moteur" },
  { id: "m13", label: "Fuite liquides (refroidissement, huile)", section: "moteur" },
  { id: "m14", label: "État visuel culasse / joint", section: "moteur" },
  { id: "m15", label: "État carter / sous moteur", section: "moteur" },
  // --- Trains roulants (15) ---
  { id: "tr1", label: "Usure pneus avant", section: "trains_roulants" },
  { id: "tr2", label: "Usure pneus arrière", section: "trains_roulants" },
  { id: "tr3", label: "Disques et plaquettes avant", section: "trains_roulants" },
  { id: "tr4", label: "Disques et plaquettes arrière", section: "trains_roulants" },
  { id: "tr5", label: "Amortisseurs avant", section: "trains_roulants" },
  { id: "tr6", label: "Amortisseurs arrière", section: "trains_roulants" },
  { id: "tr7", label: "Silentblocs / silentblocks", section: "trains_roulants" },
  { id: "tr8", label: "Rotules de direction", section: "trains_roulants" },
  { id: "tr9", label: "Crémaillère / direction", section: "trains_roulants" },
  { id: "tr10", label: "Cardans / transmission", section: "trains_roulants" },
  { id: "tr11", label: "Géométrie / parallélisme", section: "trains_roulants" },
  { id: "tr12", label: "Jeu au volant", section: "trains_roulants" },
  { id: "tr13", label: "Frein à main", section: "trains_roulants" },
  { id: "tr14", label: "Étanchéité circuit frein", section: "trains_roulants" },
  { id: "tr15", label: "Suspension (biellettes, triangles)", section: "trains_roulants" },
  // --- Carrosserie (15) ---
  { id: "c1", label: "Peinture capot", section: "carrosserie" },
  { id: "c2", label: "Portières (état, alignement)", section: "carrosserie" },
  { id: "c3", label: "Ailes avant / arrière", section: "carrosserie" },
  { id: "c4", label: "Toit / pavillon", section: "carrosserie" },
  { id: "c5", label: "Pare-chocs avant / arrière", section: "carrosserie" },
  { id: "c6", label: "Vitres latérales", section: "carrosserie" },
  { id: "c7", label: "Pare-brise (impact, bullage)", section: "carrosserie" },
  { id: "c8", label: "Bas de caisse / passages de roue", section: "carrosserie" },
  { id: "c9", label: "Rouille / corrosion", section: "carrosserie" },
  { id: "c10", label: "Traces réparation / accident", section: "carrosserie" },
  { id: "c11", label: "Coffre / portière coffre", section: "carrosserie" },
  { id: "c12", label: "Hayon / malle", section: "carrosserie" },
  { id: "c13", label: "Ouvrants (charnières, serrures)", section: "carrosserie" },
  { id: "c14", label: "Joint de porte / étanchéité", section: "carrosserie" },
  { id: "c15", label: "Rétroviseurs (carrosserie)", section: "carrosserie" },
  // --- Électricité (15) ---
  { id: "e1", label: "Batterie (tension, âge)", section: "electricite" },
  { id: "e2", label: "Alternateur", section: "electricite" },
  { id: "e3", label: "Éclairage avant / feux de croisement", section: "electricite" },
  { id: "e4", label: "Feux arrière / stop", section: "electricite" },
  { id: "e5", label: "Clignotants", section: "electricite" },
  { id: "e6", label: "Éclairage plaque", section: "electricite" },
  { id: "e7", label: "Tableau de bord (témoins)", section: "electricite" },
  { id: "e8", label: "Climatisation", section: "electricite" },
  { id: "e9", label: "Autoradio / écran", section: "electricite" },
  { id: "e10", label: "Vitres électriques", section: "electricite" },
  { id: "e11", label: "Rétroviseurs électriques", section: "electricite" },
  { id: "e12", label: "Essuie-glaces / lave-glace", section: "electricite" },
  { id: "e13", label: "Démarrage électrique (contact)", section: "electricite" },
  { id: "e14", label: "Fusibles / boîtier", section: "electricite" },
  { id: "e15", label: "Câblage visible / odeur", section: "electricite" },
  // --- Habitacle (15) ---
  { id: "h1", label: "Sièges avant (usure, réglages)", section: "habitacle" },
  { id: "h2", label: "Sièges arrière", section: "habitacle" },
  { id: "h3", label: "Ceintures de sécurité", section: "habitacle" },
  { id: "h4", label: "Tableau de bord (fissures, état)", section: "habitacle" },
  { id: "h5", label: "Volant (usure, multi-fonctions)", section: "habitacle" },
  { id: "h6", label: "Pédales (usure, jeu)", section: "habitacle" },
  { id: "h7", label: "Odeurs (humidité, brûlé)", section: "habitacle" },
  { id: "h8", label: "Tapis / moquette", section: "habitacle" },
  { id: "h9", label: "Coffre (état, outil de secours)", section: "habitacle" },
  { id: "h10", label: "Rangement (boîte à gants)", section: "habitacle" },
  { id: "h11", label: "Airbags (présence, témoin)", section: "habitacle" },
  { id: "h12", label: "Chauffage / clim habitacle", section: "habitacle" },
  { id: "h13", label: "Toit ouvrant / panoramique", section: "habitacle" },
  { id: "h14", label: "Sellerie (déchirures)", section: "habitacle" },
  { id: "h15", label: "Klaxon", section: "habitacle" },
  // --- Essai routier (15) ---
  { id: "er1", label: "Freinage (efficacité, stabilité)", section: "essai_routier" },
  { id: "er2", label: "Direction (stabilité, retour)", section: "essai_routier" },
  { id: "er3", label: "Accélération / reprise", section: "essai_routier" },
  { id: "er4", label: "Bruits en roulant", section: "essai_routier" },
  { id: "er5", label: "Vibrations (volant, pédales)", section: "essai_routier" },
  { id: "er6", label: "Comportement route (tendance)", section: "essai_routier" },
  { id: "er7", label: "Boîte de vitesses (passage)", section: "essai_routier" },
  { id: "er8", label: "Embrayage (point de patinage)", section: "essai_routier" },
  { id: "er9", label: "Différentiel / traction", section: "essai_routier" },
  { id: "er10", label: "ABS / ESP (témoins)", section: "essai_routier" },
  { id: "er11", label: "Compteur / odomètre", section: "essai_routier" },
  { id: "er12", label: "Témoins allumés au roulage", section: "essai_routier" },
  { id: "er13", label: "Consommation (cohérence)", section: "essai_routier" },
  { id: "er14", label: "Stabilité à vitesse soutenue", section: "essai_routier" },
  { id: "er15", label: "Bruit moteur en charge", section: "essai_routier" },
];

export const TOTAL_POINTS = INSPECTION_POINTS.length;

/**
 * Calcule le score d'inspection (0–100) à partir des statuts des 90 points.
 * Validé = 1, À surveiller = 0.5, Urgent = 0. Non renseigné = exclu du dénominateur.
 */
export function getInspectionScore(result: InspectionResult): { score: number; hasUrgent: boolean } {
  let sum = 0;
  let count = 0;
  let hasUrgent = false;
  for (const p of INSPECTION_POINTS) {
    const s = result[p.id] as InspectionPointStatus | undefined;
    if (s === "validated") {
      sum += 1;
      count += 1;
    } else if (s === "to_watch") {
      sum += 0.5;
      count += 1;
    } else if (s === "urgent") {
      hasUrgent = true;
      count += 1;
    }
  }
  const score = count === 0 ? 50 : Math.round((sum / INSPECTION_POINTS.length) * 100);
  return { score: Math.min(100, Math.max(0, score)), hasUrgent };
}
