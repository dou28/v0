/**
 * Service Supabase pour le module Recherche véhicules d'occasion
 */
import { supabase } from "@/utils/supabase/client";
import { calculateScore } from "@/lib/reliabilityEngine";
import type { OccasionCar, OccasionFilters } from "@/types/occasion";

export async function fetchOccasionCars(
  organizationId: string,
  filters: OccasionFilters
): Promise<OccasionCar[]> {
  let q = supabase
    .from("occasion_cars")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (filters.make) q = q.eq("make", filters.make);
  if (filters.model) q = q.eq("model", filters.model);
  if (filters.priceMin != null) q = q.gte("price", filters.priceMin);
  if (filters.priceMax != null) q = q.lte("price", filters.priceMax);
  if (filters.mileageMin != null) q = q.gte("mileage", filters.mileageMin);
  if (filters.mileageMax != null) q = q.lte("mileage", filters.mileageMax);
  if (filters.yearMin != null) q = q.gte("year", filters.yearMin);
  if (filters.yearMax != null) q = q.lte("year", filters.yearMax);
  if (filters.expertFiabilite) q = q.gte("reliability_score", 80);
  if (filters.critAir1) q = q.gte("year", 2021);

  const { data, error } = await q;
  if (error) throw error;
  const list = (data || []) as OccasionCar[];
  return list;
}

export async function fetchOccasionCarById(carId: string): Promise<OccasionCar | null> {
  const { data, error } = await supabase
    .from("occasion_cars")
    .select("*")
    .eq("id", carId)
    .single();
  if (error || !data) return null;
  return data as OccasionCar;
}

export async function getFavoriteIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("occasion_favorites")
    .select("car_id")
    .eq("user_id", userId);
  if (error) return new Set();
  return new Set((data || []).map((r: { car_id: string }) => r.car_id));
}

export async function fetchOccasionCarsByIds(organizationId: string, carIds: string[]): Promise<OccasionCar[]> {
  if (carIds.length === 0) return [];
  const { data, error } = await supabase
    .from("occasion_cars")
    .select("*")
    .eq("organization_id", organizationId)
    .in("id", carIds);
  if (error) throw error;
  return (data || []) as OccasionCar[];
}

export async function toggleFavorite(userId: string, carId: string): Promise<boolean> {
  const { data: existing } = await supabase
    .from("occasion_favorites")
    .select("id")
    .eq("user_id", userId)
    .eq("car_id", carId)
    .maybeSingle();

  if (existing) {
    await supabase.from("occasion_favorites").delete().eq("id", existing.id);
    return false;
  }
  await supabase.from("occasion_favorites").insert({ user_id: userId, car_id: carId });
  return true;
}

export async function saveSearchAlert(
  userId: string,
  organizationId: string,
  filters: OccasionFilters
): Promise<void> {
  await supabase.from("occasion_search_alerts").insert({
    user_id: userId,
    organization_id: organizationId,
    filters: filters as Record<string, unknown>,
    is_active: true,
  });
}

export async function getPriceHistory(carId: string): Promise<{ price: number; recorded_at: string }[]> {
  const { data, error } = await supabase
    .from("occasion_price_history")
    .select("price, recorded_at")
    .eq("car_id", carId)
    .order("recorded_at", { ascending: true });
  if (error) return [];
  return (data || []) as { price: number; recorded_at: string }[];
}

/** Calcule et met à jour le reliability_score d'une voiture (côté client). */
export function computeAndSetScore(car: OccasionCar): number {
  const score = calculateScore({
    engine_label: car.engine_label ?? car.engine_size,
    engine_size: car.engine_size,
    year: car.year,
    mileage: car.mileage,
    is_first_hand: car.is_first_hand,
    maintenance_book: car.maintenance_book,
    is_france_origin: car.is_france_origin,
  });
  return score;
}

export function estimateCarteGriseCost(powerCv: number, eurosPerCv = 45): number {
  return Math.round(powerCv * eurosPerCv);
}

/** Insertion d'un véhicule (ex. depuis Analyse Express "Suivre ce véhicule"). */
export async function createOccasionCar(
  organizationId: string,
  data: {
    make: string;
    model: string;
    year: number;
    mileage: number;
    price: number;
    engine_label?: string | null;
    engine_size?: string | null;
    fuel?: string;
    reliability_score?: number | null;
    is_first_hand?: boolean;
    maintenance_book?: boolean;
    is_france_origin?: boolean;
  }
): Promise<OccasionCar | null> {
  const { data: row, error } = await supabase
    .from("occasion_cars")
    .insert({
      organization_id: organizationId,
      make: data.make,
      model: data.model,
      year: data.year,
      mileage: data.mileage,
      price: data.price,
      engine_label: data.engine_label ?? null,
      engine_size: data.engine_size ?? null,
      fuel: data.fuel ?? "Diesel",
      reliability_score: data.reliability_score ?? null,
      is_first_hand: data.is_first_hand ?? false,
      maintenance_book: data.maintenance_book ?? false,
      is_france_origin: data.is_france_origin ?? true,
    })
    .select()
    .single();
  if (error) throw error;
  return row as OccasionCar;
}

/** Enregistre un prix dans l'historique (pour suivi des baisses). */
export async function addPriceToHistory(carId: string, price: number): Promise<void> {
  await supabase.from("occasion_price_history").insert({ car_id: carId, price, recorded_at: new Date().toISOString() });
}
