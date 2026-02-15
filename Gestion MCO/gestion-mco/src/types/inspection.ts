/**
 * Types pour le rapport d'inspection (90 points).
 */

export type InspectionPointStatus = "validated" | "to_watch" | "urgent";

export type InspectionResult = Record<string, InspectionPointStatus>;

export interface InspectionState {
  result: InspectionResult;
  /** Score dérivé 0–100 (calculé à partir des statuts) */
  score: number;
  /** Au moins un point "urgent" → score global plafonné < 40 */
  hasUrgent: boolean;
}
