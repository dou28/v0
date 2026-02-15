/**
 * Calcul des alertes de maintenance (revision) basees sur le kilometrage.
 * KM_Actuel vs KM_Prochaine_Revision (derive de derniere_revision_km + intervalle_revision_km).
 */

export type RevisionAlertLevel = "danger" | "warning" | null;

const REVISION_WARNING_KM = 1000;

export interface VehicleRevisionInput {
  kmActuel?: number;
  km_actuel?: number;
  derniere_revision_km?: number;
  intervalle_revision_km?: number;
  km_prochaine_revision?: number;
}

export function getKmProchaineRevision(v: VehicleRevisionInput): number | null {
  if (v.km_prochaine_revision != null && v.km_prochaine_revision > 0) {
    return v.km_prochaine_revision;
  }
  const derniere = Number(v.derniere_revision_km ?? 0);
  const intervalle = Number(v.intervalle_revision_km ?? 0);
  if (intervalle <= 0) return null;
  return derniere + intervalle;
}

export function getRevisionAlertLevel(v: VehicleRevisionInput): RevisionAlertLevel {
  const kmActuel = Number(v.kmActuel ?? v.km_actuel ?? 0);
  const kmProchaine = getKmProchaineRevision(v);
  if (kmProchaine == null || kmProchaine <= 0) return null;
  if (kmActuel >= kmProchaine) return "danger";
  if (kmProchaine - kmActuel <= REVISION_WARNING_KM) return "warning";
  return null;
}

export function getKmRestantsRevision(v: VehicleRevisionInput): number | null {
  const kmActuel = Number(v.kmActuel ?? v.km_actuel ?? 0);
  const kmProchaine = getKmProchaineRevision(v);
  if (kmProchaine == null) return null;
  return kmProchaine - kmActuel;
}

// ── Oil change alerts ──

export interface VehicleOilChangeInput {
  kmActuel?: number;
  km_actuel?: number;
  derniere_vidange_km?: number;
  intervalle_vidange_km?: number;
  prochaine_vidange_km?: number;
}

export function getKmProchaineVidange(v: VehicleOilChangeInput): number | null {
  if (v.prochaine_vidange_km != null && v.prochaine_vidange_km > 0) {
    return v.prochaine_vidange_km;
  }
  const derniere = Number(v.derniere_vidange_km ?? 0);
  const intervalle = Number(v.intervalle_vidange_km ?? 0);
  if (intervalle <= 0) return null;
  return derniere + intervalle;
}

export function getVidangeAlertLevel(v: VehicleOilChangeInput): RevisionAlertLevel {
  const kmActuel = Number(v.kmActuel ?? v.km_actuel ?? 0);
  const kmProchaine = getKmProchaineVidange(v);
  if (kmProchaine == null || kmProchaine <= 0) return null;
  if (kmActuel >= kmProchaine) return "danger";
  if (kmProchaine - kmActuel <= 500) return "warning";
  return null;
}

// ── CT alerts ──

export type CTAlertLevel = "danger" | "warning" | null;

export function getCTAlertLevel(controle_technique?: string): CTAlertLevel {
  if (!controle_technique) return null;
  const ctDate = new Date(controle_technique);
  const today = new Date();
  const diffDays = Math.floor((ctDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "danger";
  if (diffDays < 30) return "warning";
  return null;
}
