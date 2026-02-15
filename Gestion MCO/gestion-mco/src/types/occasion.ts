/** Types pour le module Recherche véhicules d'occasion */

export interface OccasionCar {
  id: string;
  organization_id: string;
  make: string;
  model: string;
  year: number;
  engine_size?: string | null;
  engine_label?: string | null;
  power_cv?: number | null;
  fuel: string;
  transmission?: string | null;
  mileage: number;
  price: number;
  reliability_score?: number | null;
  is_first_hand: boolean;
  maintenance_book: boolean;
  is_france_origin: boolean;
  vin?: string | null;
  city?: string | null;
  zip_code?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface OccasionFavorite {
  id: string;
  user_id: string;
  car_id: string;
  created_at?: string;
}

export interface OccasionSearchAlert {
  id: string;
  user_id: string;
  organization_id: string;
  filters: Record<string, unknown>;
  is_active: boolean;
  created_at?: string;
}

export interface OccasionPriceHistory {
  id: string;
  car_id: string;
  price: number;
  recorded_at: string;
}

export interface OccasionFilters {
  make?: string;
  model?: string;
  priceMin?: number;
  priceMax?: number;
  mileageMin?: number;
  mileageMax?: number;
  yearMin?: number;
  yearMax?: number;
  expertFiabilite?: boolean;
  critAir1?: boolean;
}
