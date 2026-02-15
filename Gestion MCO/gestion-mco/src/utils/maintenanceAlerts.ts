/**
 * Calcul des alertes de maintenance (révision) basées sur le kilométrage.
 * KM_Actuel vs KM_Prochaine_Revision (dérivé de derniere_revision_km + intervalle_revision_km).
 */

export type RevisionAlertLevel = "danger" | "warning" | null;

const REVISION_WARNING_KM = 1000; // Badge orange en dessous de 1000 km avant révision

export interface VehicleRevisionInput {
  kmActuel?: number;
  km_actuel?: number;
  derniere_revision_km?: number;
  intervalle_revision_km?: number;
  /** Optionnel : override de la prochaine révision (ex. garage a indiqué 185 000 km) */
  km_prochaine_revision?: number;
}

/**
 * Calcule le kilométrage de la prochaine révision.
 * Utilise km_prochaine_revision si fourni, sinon derniere_revision_km + intervalle_revision_km.
 */
export function getKmProchaineRevision(v: VehicleRevisionInput): number | null {
  if (v.km_prochaine_revision != null && v.km_prochaine_revision > 0) {
    return v.km_prochaine_revision;
  }
  const derniere = Number(v.derniere_revision_km ?? 0);
  const intervalle = Number(v.intervalle_revision_km ?? 0);
  if (intervalle <= 0) return null;
  return derniere + intervalle;
}

/**
 * Retourne le niveau d'alerte révision pour l'affichage (badge).
 * - danger : KM_Actuel >= KM_Prochaine_Revision (dépassé) → "ALERTE RÉVISION"
 * - warning : KM_Actuel à moins de 1000 km de la révision → "Révision Proche"
 * - null : pas d'alerte
 */
export function getRevisionAlertLevel(v: VehicleRevisionInput): RevisionAlertLevel {
  const kmActuel = Number(v.kmActuel ?? v.km_actuel ?? 0);
  const kmProchaine = getKmProchaineRevision(v);
  if (kmProchaine == null || kmProchaine <= 0) return null;
  if (kmActuel >= kmProchaine) return "danger";
  if (kmProchaine - kmActuel <= REVISION_WARNING_KM) return "warning";
  return null;
}

/**
 * Nombre de km restants avant la prochaine révision (peut être négatif si dépassé).
 */
export function getKmRestantsRevision(v: VehicleRevisionInput): number | null {
  const kmActuel = Number(v.kmActuel ?? v.km_actuel ?? 0);
  const kmProchaine = getKmProchaineRevision(v);
  if (kmProchaine == null) return null;
  return kmProchaine - kmActuel;
}
