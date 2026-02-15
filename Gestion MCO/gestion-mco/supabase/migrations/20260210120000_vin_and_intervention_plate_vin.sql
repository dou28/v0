-- ============================================================================
-- VIN sur véhicules + liaison factures par plaque et VIN (interventions)
-- ============================================================================

-- 1. Colonne VIN sur vehicles (17 caractères, majuscules)
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS vin TEXT;

COMMENT ON COLUMN vehicles.vin IS 'Numéro VIN (17 caractères, norme ISO 3779)';

CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON vehicles(vin) WHERE vin IS NOT NULL;

-- 2. Interventions : snapshot plaque et VIN du véhicule pour liaison factures
ALTER TABLE interventions
ADD COLUMN IF NOT EXISTS vehicle_immatriculation TEXT,
ADD COLUMN IF NOT EXISTS vehicle_vin TEXT;

COMMENT ON COLUMN interventions.vehicle_immatriculation IS 'Immatriculation du véhicule au moment de l''intervention (pour rattachement factures)';
COMMENT ON COLUMN interventions.vehicle_vin IS 'VIN du véhicule au moment de l''intervention (pour rattachement factures)';

CREATE INDEX IF NOT EXISTS idx_interventions_vehicle_immatriculation ON interventions(vehicle_immatriculation) WHERE vehicle_immatriculation IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_interventions_vehicle_vin ON interventions(vehicle_vin) WHERE vehicle_vin IS NOT NULL;
