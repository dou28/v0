/**
 * Audit Schéma Formulaire Véhicule ↔ Table vehicles (Supabase)
 * Compare chaque champ du formulaire avec les colonnes réelles et valide les types.
 * Utilisé par le Diagnostic Center (section Data).
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export type ExpectedDbType = "number" | "boolean" | "string";

export interface FormFieldSchema {
  /** Libellé affiché dans le formulaire (ex: "Dimension pneus arrière") */
  formLabel: string;
  /** Nom exact de la colonne en base (ex: "rearTireSize" ou "dimension_pneu_arriere") */
  dbColumn: string;
  /** Type attendu en BDD pour validation */
  expectedType: ExpectedDbType;
}

/**
 * Correspondance champs formulaire (VehiclesManager) → colonnes vehicles
 * et types attendus (integer pour km, boolean pour TPMR/Attelage, etc.)
 */
export const VEHICLE_FORM_FIELDS_SCHEMA: FormFieldSchema[] = [
  // Pneus
  { formLabel: "Dimension pneus avant", dbColumn: "frontTireSize", expectedType: "string" },
  { formLabel: "Dimension pneus arrière", dbColumn: "rearTireSize", expectedType: "string" },
  // Huile moteur
  { formLabel: "Capacité huile moteur", dbColumn: "engineOilCapacity", expectedType: "string" },
  { formLabel: "Type d'huile moteur", dbColumn: "engineOilType", expectedType: "string" },
  // Liquide refroidissement (mappé coolantType → coolant_type en écriture)
  { formLabel: "Liquide de refroidissement", dbColumn: "coolant_type", expectedType: "string" },
  // Intervalles (numériques)
  { formLabel: "Intervalle courroie", dbColumn: "intervalle_courroie_km", expectedType: "number" },
  { formLabel: "Intervalle vidange", dbColumn: "intervalle_vidange_km", expectedType: "number" },
  { formLabel: "Intervalle distribution", dbColumn: "intervalle_distribution_km", expectedType: "number" },
  { formLabel: "Intervalle révision", dbColumn: "intervalle_revision_km", expectedType: "number" },
  // Kilométrage (integer)
  { formLabel: "Kilométrage actuel", dbColumn: "km_actuel", expectedType: "number" },
  { formLabel: "Dernière courroie (km)", dbColumn: "derniere_courroie_km", expectedType: "number" },
  { formLabel: "Dernière révision (km)", dbColumn: "derniere_revision_km", expectedType: "number" },
  { formLabel: "Dernière distribution (km)", dbColumn: "derniere_distribution_km", expectedType: "number" },
  { formLabel: "Prochaine vidange (km)", dbColumn: "prochaine_vidange_km", expectedType: "number" },
  // Booléens
  { formLabel: "Véhicule équipé TPMR", dbColumn: "isTpmr", expectedType: "boolean" },
  { formLabel: "Attelage", dbColumn: "attelage", expectedType: "boolean" },
];

export interface SchemaAuditResult {
  ok: boolean;
  errors: string[];
  /** Colonnes manquantes (select a échoué ou colonne absente) */
  missingColumns?: string[];
  /** Colonnes avec type incorrect (ex: km en string au lieu de number) */
  typeMismatches?: { column: string; expected: ExpectedDbType; actual: string }[];
}

/**
 * Vérifie que les colonnes du formulaire existent en BDD et que les types sont corrects.
 * @param supabase - Client Supabase
 * @returns Résultat d'audit avec liste d'erreurs spécifiques
 */
export async function runVehicleSchemaAudit(
  supabase: SupabaseClient
): Promise<SchemaAuditResult> {
  const errors: string[] = [];
  const missingColumns: string[] = [];
  const typeMismatches: { column: string; expected: ExpectedDbType; actual: string }[] = [];

  const columns = VEHICLE_FORM_FIELDS_SCHEMA.map((f) => f.dbColumn).join(", ");

  const { data: rows, error: selectError } = await supabase
    .from("vehicles")
    .select(columns)
    .limit(1);

  if (selectError) {
    const msg = selectError.message || "";
    // PostgREST peut indiquer une colonne inexistante
    if (msg.includes("column") && msg.includes("does not exist")) {
      errors.push(`Colonne manquante en BDD: ${msg}`);
      missingColumns.push(msg);
    } else {
      errors.push(`Erreur lecture vehicles: ${msg}`);
    }
    return { ok: false, errors, missingColumns, typeMismatches };
  }

  if (!rows || rows.length === 0) {
    return { ok: true, errors: [] }; // Pas de véhicule pour tester les types
  }

  const row = rows[0] as Record<string, unknown>;

  for (const field of VEHICLE_FORM_FIELDS_SCHEMA) {
    const col = field.dbColumn;
    const value = row[col];
    const expected = field.expectedType;

    // Colonne absente du résultat (ne devrait pas arriver si select a réussi)
    if (value === undefined && !(col in row)) {
      missingColumns.push(col);
      errors.push(`Champ "${field.formLabel}": colonne "${col}" absente en BDD.`);
      continue;
    }

    // Null est accepté pour tous les types
    if (value === null) continue;

    const actual = typeof value;
    const typeOk =
      (expected === "number" && actual === "number") ||
      (expected === "boolean" && actual === "boolean") ||
      (expected === "string" && actual === "string");

    if (!typeOk) {
      typeMismatches.push({ column: col, expected, actual });
      errors.push(
        `Champ "${field.formLabel}" (${col}): attendu ${expected}, reçu ${actual} en BDD.`
      );
    }
  }

  // Vérification spéciale: km est parfois en string en BDD alors qu'on souhaite integer
  const kmValue = row["km"];
  if (kmValue !== undefined && kmValue !== null && typeof kmValue !== "number") {
    errors.push(
      `Colonne "km": attendu integer (ou number), reçu ${typeof kmValue} en BDD. Préférer km_actuel (integer).`
    );
    typeMismatches.push({ column: "km", expected: "number", actual: typeof kmValue });
  }

  return {
    ok: errors.length === 0,
    errors,
    missingColumns: missingColumns.length ? missingColumns : undefined,
    typeMismatches: typeMismatches.length ? typeMismatches : undefined,
  };
}
