/**
 * Schémas de validation Zod
 * Règle 100 : Validation de toutes les données entrantes avant envoi à Supabase
 */

import { z } from "zod";

// ============================================================================
// SCHÉMAS VÉHICULES
// ============================================================================

export const vehicleInsertSchema = z.object({
  organization_id: z.string().uuid("organization_id doit être un UUID valide"),
  immatriculation: z.string().min(1, "L'immatriculation est requise").max(20, "L'immatriculation est trop longue"),
  marque: z.string().min(1, "La marque est requise").max(50, "La marque est trop longue"),
  modele: z.string().min(1, "Le modèle est requis").max(50, "Le modèle est trop long"),
  type: z.string().min(1, "Le type est requis"),
  annee_mise_circulation: z.string().regex(/^\d{4}$/, "L'année doit être au format YYYY"),
  finition: z.string().max(100).nullable().optional(),
  couleur: z.string().max(50).nullable().optional(),
  statut: z.string().max(50).optional(),
  chauffeur: z.string().uuid().nullable().optional(),
  km: z.string().max(20).optional(),
  kmActuel: z.number().int().min(0).optional(),
  nombre_places: z.number().int().min(1).max(50).optional(),
  derniere_revision_km: z.number().int().min(0).nullable().optional(),
  derniere_distribution_km: z.number().int().min(0).nullable().optional(),
  derniere_courroie_km: z.number().int().min(0).nullable().optional(),
  derniere_vidange_km: z.number().int().min(0).nullable().optional(),
  intervalle_revision_km: z.number().int().min(0).nullable().optional(),
  intervalle_distribution_km: z.number().int().min(0).nullable().optional(),
  intervalle_courroie_km: z.number().int().min(0).nullable().optional(),
  intervalle_vidange_km: z.number().int().min(0).nullable().optional(),
  prochaine_vidange_km: z.number().int().min(0).nullable().optional(),
  controle_technique: z.string().max(50).nullable().optional(),
  photo: z.string().url().nullable().optional(),
  isTaxi: z.boolean().nullable().optional(),
  has_credit: z.boolean().nullable().optional(),
  credit_type: z.string().max(50).nullable().optional(),
  credit_amount: z.number().min(0).nullable().optional(),
  credit_amount_ht: z.number().min(0).nullable().optional(),
  credit_tva: z.number().min(0).nullable().optional(),
  credit_monthly_payment: z.number().min(0).nullable().optional(),
  credit_start_date: z.union([
    z.string().datetime().nullable(),
    z.string().regex(/^\d{4}-\d{2}-\d{2}/).transform((val) => {
      // Convertir format YYYY-MM-DD en ISO 8601
      try {
        const date = new Date(val);
        return isNaN(date.getTime()) ? null : date.toISOString();
      } catch {
        return null;
      }
    }).nullable(),
    z.literal('').transform(() => null),
    z.null()
  ]).optional(),
  credit_end_date: z.union([
    z.string().datetime().nullable(),
    z.string().regex(/^\d{4}-\d{2}-\d{2}/).transform((val) => {
      // Convertir format YYYY-MM-DD en ISO 8601
      try {
        const date = new Date(val);
        return isNaN(date.getTime()) ? null : date.toISOString();
      } catch {
        return null;
      }
    }).nullable(),
    z.literal('').transform(() => null),
    z.null()
  ]).optional(),
  credit_bank: z.string().max(100).nullable().optional(),
  /** VIN : exactement 17 caractères (A-HJ-NPR-Z et 0-9, pas I/O/Q) */
  vin: z
    .string()
    .max(17)
    .refine((v) => !v || v.length === 0 || v.length === 17, "Le VIN doit contenir exactement 17 caractères")
    .refine((v) => !v || v.length === 0 || /^[A-HJ-NPR-Z0-9]{17}$/i.test(v), "Le VIN ne peut contenir que lettres (sauf I,O,Q) et chiffres")
    .transform((v) => (v && v.trim() ? v.toUpperCase() : null))
    .nullable()
    .optional(),
});

export const vehicleUpdateSchema = vehicleInsertSchema.partial().extend({
  organization_id: z.string().uuid().optional(),
  immatriculation: z.string().min(1).max(20).optional(),
  marque: z.string().min(1).max(50).optional(),
  modele: z.string().min(1).max(50).optional(),
  type: z.string().min(1).optional(),
  annee_mise_circulation: z.string().regex(/^\d{4}$/).optional(),
  // Champs snake_case pour compatibilité Supabase
  km_actuel: z.number().int().min(0).optional(),
  date_releve_km: z.string().optional(),
  vin: z
    .string()
    .max(17)
    .refine((v) => !v || v.length === 0 || v.length === 17, "Le VIN doit contenir exactement 17 caractères")
    .refine((v) => !v || v.length === 0 || /^[A-HJ-NPR-Z0-9]{17}$/i.test(v), "Le VIN ne peut contenir que lettres (sauf I,O,Q) et chiffres")
    .transform((v) => (v && v.trim() ? v.toUpperCase() : null))
    .nullable()
    .optional(),
}).passthrough();

// ============================================================================
// SCHÉMAS CHAUFFEURS
// ============================================================================

export const driverInsertSchema = z.object({
  organization_id: z.string().uuid("organization_id doit être un UUID valide"),
  nom: z.string().min(1, "Le nom est requis").max(100, "Le nom est trop long"),
  prenom: z.string().min(1, "Le prénom est requis").max(100, "Le prénom est trop long"),
  email: z.string().email("Email invalide").max(255).nullable().optional(),
  tel: z.string().regex(/^[0-9+\s\-()]+$/, "Numéro de téléphone invalide").max(20).nullable().optional(),
  statut: z.string().max(50).optional(),
});

export const driverUpdateSchema = driverInsertSchema.partial().extend({
  organization_id: z.string().uuid().optional(),
  nom: z.string().min(1).max(100).optional(),
  prenom: z.string().min(1).max(100).optional(),
  email: z.string().email().max(255).nullable().optional(),
  tel: z.string().regex(/^[0-9+\s\-()]+$/).max(20).nullable().optional(),
  // CORRECTION: Ajouter tous les champs manquants pour la mise à jour
  // CORRECTION: Accepter les chaînes vides et les convertir en null
  visite_medicale: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  visite_sistel: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  isTaxi: z.boolean().optional(),
  fco_date: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  carte_pro_numero: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  carte_pro_validite: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  technical_json: z.record(z.any()).nullable().optional(), // Données techniques (FCO - Date de validité, Numéros Carte PRO, etc.)
  custom_fields: z.array(z.object({
    id: z.string(),
    label: z.string(),
    value: z.string()
  })).nullable().optional(),
  vehicule: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  dateEntree: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  date_naissance: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
  lieu_naissance: z.union([z.string(), z.literal(""), z.null()]).optional().transform(val => val === "" ? null : val),
});

// ============================================================================
// FONCTIONS DE VALIDATION
// ============================================================================

/**
 * Valide les données d'un véhicule avant insertion
 */
export function validateVehicleInsert(data: unknown): { success: boolean; data?: z.infer<typeof vehicleInsertSchema>; error?: string } {
  try {
    const validated = vehicleInsertSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') 
      };
    }
    return { success: false, error: "Erreur de validation inconnue" };
  }
}

/**
 * Valide les données d'un véhicule avant mise à jour
 */
export function validateVehicleUpdate(data: unknown): { success: boolean; data?: z.infer<typeof vehicleUpdateSchema>; error?: string } {
  try {
    const validated = vehicleUpdateSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') 
      };
    }
    return { success: false, error: "Erreur de validation inconnue" };
  }
}

/**
 * Valide les données d'un chauffeur avant insertion
 */
export function validateDriverInsert(data: unknown): { success: boolean; data?: z.infer<typeof driverInsertSchema>; error?: string } {
  try {
    const validated = driverInsertSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') 
      };
    }
    return { success: false, error: "Erreur de validation inconnue" };
  }
}

/**
 * Valide les données d'un chauffeur avant mise à jour
 */
export function validateDriverUpdate(data: unknown): { success: boolean; data?: z.infer<typeof driverUpdateSchema>; error?: string } {
  try {
    const validated = driverUpdateSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        error: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ') 
      };
    }
    return { success: false, error: "Erreur de validation inconnue" };
  }
}
