-- ============================================================================
-- AJOUT COLONNES TECHNIQUES À LA TABLE vehicles
-- ============================================================================
-- Ajoute les colonnes nécessaires pour le chatbot de flotte :
-- - plate_number (indexé) : alias pour immatriculation, indexé pour recherche rapide
-- - oil_type : type d'huile moteur
-- - coolant_type : type de liquide de refroidissement
-- - tire_specs : spécifications des pneus (TEXT)
-- - technical_json : données techniques supplémentaires (JSONB)
-- ============================================================================

-- 1. Ajouter plate_number (alias pour immatriculation, indexé)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'plate_number'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN plate_number TEXT;
    -- Créer un index pour les recherches rapides par immatriculation
    CREATE INDEX IF NOT EXISTS idx_vehicles_plate_number 
    ON vehicles(plate_number);
    -- Synchroniser avec immatriculation existante
    UPDATE vehicles 
    SET plate_number = immatriculation 
    WHERE plate_number IS NULL AND immatriculation IS NOT NULL;
    RAISE NOTICE '✅ Colonne plate_number créée et indexée';
  ELSE
    RAISE NOTICE '✅ Colonne plate_number existe déjà';
  END IF;
END $$;

-- 2. Ajouter oil_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'oil_type'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN oil_type TEXT;
    -- Synchroniser avec engineOilType existant si disponible
    UPDATE vehicles 
    SET oil_type = "engineOilType" 
    WHERE oil_type IS NULL AND "engineOilType" IS NOT NULL;
    RAISE NOTICE '✅ Colonne oil_type créée';
  ELSE
    RAISE NOTICE '✅ Colonne oil_type existe déjà';
  END IF;
END $$;

-- 3. Ajouter coolant_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'coolant_type'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN coolant_type TEXT;
    RAISE NOTICE '✅ Colonne coolant_type créée';
  ELSE
    RAISE NOTICE '✅ Colonne coolant_type existe déjà';
  END IF;
END $$;

-- 4. Ajouter tire_specs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'tire_specs'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN tire_specs TEXT;
    -- Synchroniser avec frontTireSize et rearTireSize si disponibles
    UPDATE vehicles 
    SET tire_specs = CONCAT(
      COALESCE("frontTireSize", ''), 
      CASE WHEN "frontTireSize" IS NOT NULL AND "rearTireSize" IS NOT NULL THEN ' / ' ELSE '' END,
      COALESCE("rearTireSize", '')
    )
    WHERE tire_specs IS NULL 
    AND ("frontTireSize" IS NOT NULL OR "rearTireSize" IS NOT NULL);
    RAISE NOTICE '✅ Colonne tire_specs créée';
  ELSE
    RAISE NOTICE '✅ Colonne tire_specs existe déjà';
  END IF;
END $$;

-- 5. Ajouter technical_json (JSONB)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'technical_json'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN technical_json JSONB DEFAULT '{}'::jsonb;
    -- Créer un index GIN pour les recherches JSONB
    CREATE INDEX IF NOT EXISTS idx_vehicles_technical_json 
    ON vehicles USING GIN (technical_json);
    RAISE NOTICE '✅ Colonne technical_json créée et indexée';
  ELSE
    RAISE NOTICE '✅ Colonne technical_json existe déjà';
  END IF;
END $$;

-- 6. Créer un trigger pour synchroniser plate_number avec immatriculation
CREATE OR REPLACE FUNCTION sync_plate_number_from_immatriculation()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.immatriculation IS NOT NULL AND (NEW.plate_number IS NULL OR NEW.plate_number != NEW.immatriculation) THEN
    NEW.plate_number := NEW.immatriculation;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_plate_number ON vehicles;
CREATE TRIGGER trigger_sync_plate_number
  BEFORE INSERT OR UPDATE ON vehicles
  FOR EACH ROW
  EXECUTE FUNCTION sync_plate_number_from_immatriculation();

-- 7. Vérification finale
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name IN ('plate_number', 'oil_type', 'coolant_type', 'tire_specs', 'technical_json')
ORDER BY column_name;
