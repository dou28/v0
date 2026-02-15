/**
 * Outils de l'Agent Autonome Flotte
 * - Réconciliation chauffeur ↔ véhicule assigné (par email utilisateur)
 * - Création dossier Drive par immatriculation
 * - Mise à jour véhicule + intervention + ligne Google Sheet
 */

import { supabase } from "@/utils/supabase/client";
import { projectId, publicAnonKey } from "@/utils/supabase/info";
import * as dataService from "@/services/dataService";
import type { Database } from "@/types/database.types";

type VehicleRow = Database["public"]["Tables"]["vehicles"]["Row"];
type DriverRow = Database["public"]["Tables"]["drivers"]["Row"];

export interface CurrentDriverVehicle {
  driver: DriverRow;
  vehicle: VehicleRow;
  assignmentId: string;
}

/**
 * Identifie le chauffeur courant (par email utilisateur ou, à terme, numéro WhatsApp) et son véhicule assigné.
 * Règle 1400 : Réconciliation — l'IA doit savoir quel chauffeur parle pour mettre à jour le bon véhicule.
 * Utilisé avant toute action de l'agent (session = email ; extension future = téléphone/WhatsApp).
 */
export async function getCurrentDriverAndVehicle(
  organizationId: string,
  userEmail: string | null
): Promise<CurrentDriverVehicle | null> {
  if (!userEmail?.trim()) return null;

  const { data: drivers } = await dataService.getDriversByOrganization(organizationId, 0, 50);
  if (!drivers?.length) return null;

  const emailNorm = userEmail.trim().toLowerCase();
  const driver = drivers.find(
    (d) => d.email?.trim().toLowerCase() === emailNorm
  );
  if (!driver) return null;

  const assignment = await getAssignmentForDriver(driver.id, organizationId);
  if (!assignment?.vehicle_id) return null;

  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", assignment.vehicle_id)
    .single();

  if (!vehicle) return null;

  return {
    driver,
    vehicle: vehicle as VehicleRow,
    assignmentId: assignment.id,
  };
}

/**
 * Identifie le chauffeur par numéro de téléphone (règle 1400 — extension WhatsApp).
 * Utilise le champ drivers.tel pour le matching.
 */
export async function getCurrentDriverAndVehicleByPhone(
  organizationId: string,
  phone: string | null
): Promise<CurrentDriverVehicle | null> {
  if (!phone?.trim()) return null;

  const { data: drivers } = await dataService.getDriversByOrganization(organizationId, 0, 50);
  if (!drivers?.length) return null;

  const telNorm = phone.replace(/\s/g, "").replace(/^\+33/, "0");
  const driver = drivers.find((d) => {
    const dTel = (d as { tel?: string }).tel ?? (d as { telephone?: string }).telephone ?? "";
    return dTel.replace(/\s/g, "").replace(/^\+33/, "0") === telNorm || dTel.endsWith(telNorm) || telNorm.endsWith(dTel);
  });
  if (!driver) return null;

  const assignment = await getAssignmentForDriver(driver.id, organizationId);
  if (!assignment?.vehicle_id) return null;

  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", assignment.vehicle_id)
    .single();

  if (!vehicle) return null;

  return {
    driver,
    vehicle: vehicle as VehicleRow,
    assignmentId: assignment.id,
  };
}

async function getAssignmentForDriver(
  driverId: string,
  organizationId: string
): Promise<{ id: string; vehicle_id: string } | null> {
  const { data: assignments } = await supabase
    .from("driver_assignments")
    .select("id, vehicle_id")
    .eq("driver_id", driverId)
    .eq("organization_id", organizationId)
    .is("end_date", null)
    .limit(1);

  const assignment = Array.isArray(assignments) && assignments[0] ? assignments[0] : null;
  return assignment as { id: string; vehicle_id: string } | null;
}

/**
 * Crée le dossier Drive par immatriculation (Org → Historique interventions → IMMAT).
 * Appelle l'Edge Function ensure-folder.
 */
export async function ensureDriveFolderByImmat(
  organizationName: string,
  immatriculation: string,
  accessToken?: string
): Promise<{ folderId: string } | null> {
  const url = `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/ensure-folder`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: publicAnonKey,
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  else headers.Authorization = `Bearer ${publicAnonKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ organizationName, immatriculation }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { folderId?: string };
  return data.folderId ? { folderId: data.folderId } : null;
}

/**
 * Après création d'une intervention en base, synchronise le Google Sheet du véhicule.
 * Appelle create-or-update qui recharge les interventions et écrit le tableau.
 */
export async function syncSheetAfterIntervention(
  vehicleId: string,
  immatriculation: string
): Promise<boolean> {
  const url = `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/create-or-update`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${publicAnonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ vehicleId, immatriculation }),
  });
  return res.ok;
}

/**
 * Réconciliation automatique : met à jour le km du véhicule assigné au chauffeur courant,
 * crée une intervention "Relevé km", puis synchronise le Sheet.
 */
export async function reconcileKmAndSync(
  organizationId: string,
  userEmail: string | null,
  kilometrage: number,
  organizationName: string
): Promise<{ success: boolean; vehicleImmat?: string; error?: string }> {
  const ctx = await getCurrentDriverAndVehicle(organizationId, userEmail);
  if (!ctx) {
    return { success: false, error: "Chauffeur non identifié ou véhicule non assigné. Vérifiez que votre email est celui du chauffeur et qu'une assignation existe." };
  }

  const immat = ctx.vehicle.immatriculation || (ctx.vehicle as { plate_number?: string })?.plate_number || "";
  if (!immat) return { success: false, error: "Véhicule sans immatriculation." };

  const dateIso = new Date().toISOString().split("T")[0];

  const { error: updateErr } = await supabase
    .from("vehicles")
    .update({
      km_actuel: kilometrage,
      date_releve_km: dateIso,
    })
    .eq("id", ctx.vehicle.id);

  if (updateErr) return { success: false, error: updateErr.message };

  const { data: intervention, error: createErr } = await dataService.createIntervention(
    {
      vehicule_id: ctx.vehicle.id,
      type: "Relevé km",
      description: `Relevé kilométrique : ${kilometrage.toLocaleString("fr-FR")} km`,
      date: dateIso,
      kilometrage,
      lieu: null,
      cout: null,
    },
    organizationId
  );

  if (createErr || !intervention) {
    return { success: false, error: createErr?.message || "Erreur création intervention." };
  }

  const synced = await syncSheetAfterIntervention(ctx.vehicle.id, immat);
  if (!synced) {
    return { success: true, vehicleImmat: immat }; // km et intervention OK, Sheet peut être mis à jour plus tard
  }

  return { success: true, vehicleImmat: immat };
}

/** Mots-clés pour détecter une question technique (huile, pneus, courroie, vidange, etc.) */
const TECHNICAL_KEYWORDS = [
  "huile", "oil", "pneu", "tire", "tyre", "courroie", "belt", "vidange",
  "coolant", "liquide refroidissement", "intervalle", "technique", "mécanique",
  "motor", "moteur", "frein", "brake", "plaquette", "disque",
];

/**
 * Détecte si le message est une question technique (mécanique, huile, pneus, courroie, etc.).
 */
export function isTechnicalQuestion(text: string): boolean {
  if (!text?.trim()) return false;
  const t = text.trim().toLowerCase().normalize("NFD").replace(/\u0300-\u036f/g, "");
  return TECHNICAL_KEYWORDS.some((kw) => t.includes(kw.toLowerCase()));
}

/**
 * Extrait un nom de chauffeur d'une question type "Quelle huile pour le camion de Philippe ?", "véhicule de Christelle".
 */
export function extractDriverNameFromQuestion(text: string): string | null {
  if (!text?.trim()) return null;
  const t = text.trim();
  const patterns = [
    /(?:camion|véhicule|voiture|auto)\s+(?:de|du)\s+([A-Za-zÀ-ÿ\s\-']{2,50})/i,
    /(?:de|du|pour)\s+([A-Za-zÀ-ÿ\s\-']{2,50}?)(?:\s*\?|$)/i,
    /(?:pour)\s+([A-Za-zÀ-ÿ\s\-']{2,50})/i,
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m?.[1]) {
      const name = m[1].trim().replace(/\s+/g, " ");
      if (name.length >= 2 && !/^(quel|quelle|quels|quelles|le|la|les|du|de)$/i.test(name)) return name;
    }
  }
  return null;
}

/** Fiche technique véhicule (données cibles) */
export interface VehicleTechnicalData {
  id: string;
  immatriculation?: string | null;
  marque?: string | null;
  modele?: string | null;
  engineOilType?: string | null;
  engineOilCapacity?: string | null;
  frontTireSize?: string | null;
  rearTireSize?: string | null;
  coolant_type?: string | null;
  intervalle_vidange_km?: number | null;
}

/**
 * Liste des véhicules de la flotte pour le sélecteur rapide (id, immat, marque, modele).
 */
export async function getVehiclesListForOrganization(
  organizationId: string
): Promise<{ id: string; immatriculation: string; marque: string; modele: string }[]> {
  const { data, error } = await supabase
    .from("vehicles")
    .select("id, immatriculation, marque, modele")
    .eq("organization_id", organizationId)
    .order("immatriculation", { ascending: true })
    .limit(50);
  if (error || !data) return [];
  return data as { id: string; immatriculation: string; marque: string; modele: string }[];
}

/**
 * Récupère les données techniques d'un véhicule (huile, pneus, coolant, intervalle vidange).
 */
export async function getVehicleTechnicalData(vehicleId: string): Promise<VehicleTechnicalData | null> {
  const { data, error } = await supabase
    .from("vehicles")
    .select(
      "id, immatriculation, marque, modele, engineOilType, engineOilCapacity, frontTireSize, rearTireSize, coolant_type, intervalle_vidange_km"
    )
    .eq("id", vehicleId)
    .single();
  if (error || !data) return null;
  return data as VehicleTechnicalData;
}

/**
 * Extrait un nom de chauffeur d'un texte type transfert WhatsApp (admin).
 * Ex. "Reçu de Christelle Martin", "Photo de Philippe Durand", "De Jean Dupont".
 */
export function extractDriverNameFromText(text: string): string | null {
  if (!text?.trim()) return null;
  const t = text.trim();
  const patterns = [
    /(?:reçu de|photo de|de|pour)\s+([A-Za-zÀ-ÿ\s\-']{2,50})/i,
    /^([A-Za-zÀ-ÿ\s\-']{2,50})$/,
  ];
  for (const re of patterns) {
    const m = t.match(re);
    if (m?.[1]) {
      const name = m[1].trim().replace(/\s+/g, " ");
      if (name.length >= 2) return name;
    }
  }
  return null;
}

/**
 * Recherche les chauffeurs par nom (prénom, nom ou "Prénom Nom").
 * Retourne les chauffeurs avec véhicule assigné pour désambiguïsation (homonymes).
 */
export async function findDriversByName(
  organizationId: string,
  nameFragment: string
): Promise<CurrentDriverVehicle[]> {
  if (!nameFragment?.trim()) return [];

  const { data: drivers } = await dataService.getDriversByOrganization(organizationId, 0, 100);
  if (!drivers?.length) return [];

  const frag = nameFragment.trim().toLowerCase().normalize("NFD").replace(/\u0300-\u036f/g, "");
  const words = frag.split(/\s+/).filter(Boolean);

  const match = (d: DriverRow) => {
    const prenom = (d.prenom ?? "").toLowerCase().normalize("NFD").replace(/\u0300-\u036f/g, "");
    const nom = (d.nom ?? "").toLowerCase().normalize("NFD").replace(/\u0300-\u036f/g, "");
    const full = `${prenom} ${nom}`.trim();
    const fullReverse = `${nom} ${prenom}`.trim();
    if (frag === prenom || frag === nom || frag === full || frag === fullReverse) return true;
    if (words.length >= 2) {
      const matchFirst = prenom.startsWith(words[0]) || nom.startsWith(words[0]);
      const matchSecond = nom.startsWith(words[1]) || prenom.startsWith(words[1]);
      if (matchFirst && matchSecond) return true;
    }
    if (prenom.includes(frag) || nom.includes(frag) || full.includes(frag)) return true;
    return false;
  };

  const results: CurrentDriverVehicle[] = [];
  for (const driver of drivers) {
    if (!match(driver)) continue;
    const assignment = await getAssignmentForDriver(driver.id, organizationId);
    if (!assignment?.vehicle_id) continue;
    const { data: vehicle } = await supabase
      .from("vehicles")
      .select("*")
      .eq("id", assignment.vehicle_id)
      .single();
    if (vehicle) {
      results.push({
        driver: driver as DriverRow,
        vehicle: vehicle as VehicleRow,
        assignmentId: assignment.id,
      });
    }
  }
  return results;
}

/**
 * Réconciliation pour un chauffeur explicite (mode admin WhatsApp).
 * Met à jour le véhicule assigné à ce chauffeur, crée l'intervention, synchronise le Sheet.
 */
export async function reconcileKmAndSyncForDriver(
  ctx: CurrentDriverVehicle,
  kilometrage: number,
  organizationId: string,
  organizationName: string
): Promise<{ success: boolean; vehicleImmat?: string; driverName?: string; error?: string }> {
  const immat = ctx.vehicle.immatriculation || (ctx.vehicle as { plate_number?: string })?.plate_number || "";
  if (!immat) return { success: false, error: "Véhicule sans immatriculation." };

  const dateIso = new Date().toISOString().split("T")[0];
  const driverName = `${ctx.driver.prenom ?? ""} ${ctx.driver.nom ?? ""}`.trim() || "Chauffeur";

  const { error: updateErr } = await supabase
    .from("vehicles")
    .update({ km_actuel: kilometrage, date_releve_km: dateIso })
    .eq("id", ctx.vehicle.id);

  if (updateErr) return { success: false, error: updateErr.message };

  const { data: intervention, error: createErr } = await dataService.createIntervention(
    {
      vehicule_id: ctx.vehicle.id,
      type: "Relevé km",
      description: `Relevé kilométrique : ${kilometrage.toLocaleString("fr-FR")} km`,
      date: dateIso,
      kilometrage,
      lieu: null,
      cout: null,
    },
    organizationId
  );

  if (createErr || !intervention) {
    return { success: false, error: createErr?.message ?? "Erreur création intervention." };
  }

  const synced = await syncSheetAfterIntervention(ctx.vehicle.id, immat);
  return { success: true, vehicleImmat: immat, driverName };
}

/**
 * Extrait un kilométrage d'un texte (ticket d'essence, relevé, etc.).
 * Formats reconnus : "125000", "km 125 000", "125 000 km", "kilomètre 125000", "125.000", "125,000".
 * Retourne le plus grand nombre plausible (5 à 7 chiffres) trouvé, typiquement le totaliseur.
 */
export function extractKmFromText(text: string): number | null {
  if (!text?.trim()) return null;
  const normalized = text
    .replace(/,/g, " ")
    .replace(/\.(?=\d)/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
  const parseNum = (raw: string): number | null => {
    const num = parseInt(raw.replace(/\s/g, ""), 10);
    return !isNaN(num) && num >= 10000 && num <= 9999999 ? num : null;
  };
  let best: number | null = null;
  // 1) Contexte explicite km / kilomètre / compteur / total
  const explicit = normalized.match(/\b(?:km|kilom[eè]tre|odometer|compteur|total|relev[eé])\s*[:\s]*(\d[\d\s]{3,9})\s*(?:km)?/i);
  if (explicit?.[1]) {
    const n = parseNum(explicit[1]);
    if (n && (best === null || n > best)) best = n;
  }
  // 2) Nombre suivi de "km" ou "kilomètres"
  const afterKm = normalized.matchAll(/\b(\d[\d\s]{3,9})\s*(?:km|kilom[eè]tres?)\b/gi);
  for (const m of afterKm) {
    const n = parseNum(m[1]);
    if (n && (best === null || n > best)) best = n;
  }
  // 3) Fallback : plus grand nombre 5–7 chiffres (évite années 2024, petits montants)
  const fallback = normalized.matchAll(/\b(\d{5,7})\b/g);
  for (const m of fallback) {
    const n = parseNum(m[1]);
    if (n && (best === null || n > best)) best = n;
  }
  return best;
}
