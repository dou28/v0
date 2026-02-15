/**
 * Service Chatbot IA flotte (Edge Function fleet-chat)
 * Appel Groq/Gemini et exécution des actions (mise à jour km, etc.)
 */

import { supabase } from "@/utils/supabase/client";
import { supabaseUrl } from "@/utils/supabase/info";
import * as dataService from "@/services/dataService";
import type { Vehicle } from "@/contexts/DataContext";
import type { Intervention } from "@/contexts/DataContext";

export interface FleetChatAction {
  type: "update_vehicle_km" | "update_vehicle_field";
  vehicleId?: string;
  immatriculation?: string;
  addKm?: number;
  setKm?: number;
  field?: string;
  value?: string | number;
}

export interface FleetChatResponse {
  reply: string;
  actions?: FleetChatAction[];
}

export interface FleetChatContext {
  vehicles: Array<Record<string, unknown>>;
  interventions: Array<Record<string, unknown>>;
}

/**
 * Appelle l'Edge Function fleet-chat avec le message et le contexte flotte.
 * @param message Message utilisateur
 * @param context Véhicules et interventions (snapshot)
 * @param history Historique de conversation optionnel
 */
export async function callFleetChat(
  message: string,
  context: FleetChatContext,
  history?: Array<{ role: "user" | "assistant"; content: string }>
): Promise<FleetChatResponse> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) {
    return {
      reply: "Vous devez être connecté pour utiliser l'assistant IA.",
      actions: [],
    };
  }

  const res = await fetch(`${supabaseUrl}/functions/v1/fleet-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      message: message.trim(),
      history,
      context: {
        vehicles: context.vehicles,
        interventions: context.interventions,
      },
    }),
  });

  const data = (await res.json()) as FleetChatResponse & { error?: string };
  if (!res.ok) {
    return {
      reply: data.reply ?? data.error ?? "Erreur lors de l'appel à l'assistant.",
      actions: [],
    };
  }
  return {
    reply: data.reply ?? "Pas de réponse.",
    actions: data.actions ?? [],
  };
}

/**
 * Exécute les actions retournées par l'IA (ex: ajout de km au compteur).
 * Retourne un résumé des actions effectuées.
 */
export async function executeFleetChatActions(
  actions: FleetChatAction[],
  vehicles: Vehicle[]
): Promise<{ done: string[]; errors: string[] }> {
  const done: string[] = [];
  const errors: string[] = [];

  for (const action of actions) {
    if (action.type === "update_vehicle_km") {
      const vehicle = resolveVehicle(action, vehicles);
      if (!vehicle) {
        errors.push(
          `Véhicule non trouvé (${action.immatriculation ?? action.vehicleId}).`
        );
        continue;
      }
      const currentKm = Number(vehicle.kmActuel ?? vehicle.km ?? 0) || 0;
      const newKm =
        action.setKm != null ? action.setKm : currentKm + (action.addKm ?? 0);
      const { error } = await dataService.updateVehicle(vehicle.id, {
        km_actuel: newKm,
      });
      if (error) {
        errors.push(`${vehicle.immatriculation}: ${error.message}`);
      } else {
        done.push(
          `Compteur ${vehicle.immatriculation} mis à jour : ${newKm.toLocaleString("fr-FR")} km`
        );
      }
    } else if (action.type === "update_vehicle_field" && action.field && action.value !== undefined) {
      const vehicle = resolveVehicle(action, vehicles);
      if (!vehicle) {
        errors.push(
          `Véhicule non trouvé (${action.immatriculation ?? action.vehicleId}).`
        );
        continue;
      }
      const payload = { [action.field]: action.value } as Record<string, unknown>;
      const { error } = await dataService.updateVehicle(vehicle.id, payload);
      if (error) {
        errors.push(`${vehicle.immatriculation} (${action.field}): ${error.message}`);
      } else {
        done.push(
          `${vehicle.immatriculation} : ${action.field} mis à jour.`
        );
      }
    }
  }

  return { done, errors };
}

function resolveVehicle(
  action: FleetChatAction,
  vehicles: Vehicle[]
): Vehicle | undefined {
  if (action.vehicleId) {
    return vehicles.find((v) => v.id === action.vehicleId);
  }
  if (action.immatriculation) {
    const immat = action.immatriculation.toUpperCase().replace(/\s/g, "");
    return vehicles.find(
      (v) =>
        v.immatriculation?.toUpperCase().replace(/\s/g, "") === immat
    );
  }
  return undefined;
}

/**
 * Convertit les véhicules et interventions du DataContext en format envoyé à l'IA.
 */
export function buildFleetChatContext(
  vehicles: Vehicle[],
  interventions: Intervention[]
): FleetChatContext {
  return {
    vehicles: vehicles.map((v) => ({
      id: v.id,
      immatriculation: v.immatriculation,
      marque: v.marque,
      modele: v.modele,
      km_actuel: v.kmActuel,
      km: v.km,
      prochaine_vidange_km: v.prochaine_vidange_km,
      controle_technique: v.controle_technique,
      creditEndDate: v.creditEndDate,
      creditType: v.creditType,
      creditAmountHT: v.creditAmountHT,
      creditTVA: v.creditTVA,
      credit_amount_ht: v.creditAmountHT,
      credit_tva: v.creditTVA,
      credit_type: v.creditType,
      credit_end_date: v.creditEndDate,
    })),
    interventions: interventions.map((i) => ({
      id: i.id,
      date: i.date,
      type: i.type,
      description: i.description,
      cout: i.cout,
      kilometrage: i.kilometrage,
      vehiculeId: i.vehiculeId,
      created_at: (i as { created_at?: string }).created_at,
    })),
  };
}
