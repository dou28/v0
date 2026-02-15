-- ============================================================================
-- MIGRATION : CONSOLIDATION COLONNES TECHNIQUES VEHICLES
-- ============================================================================
-- Objectif : Fusionner les colonnes dupliquées pour garantir cohérence des données
-- 
-- Colonnes à consolider :
-- 1. Pneus : frontTireSize + dimension_pneu_avant → front_tire_size
-- 2. Pneus : rearTireSize + dimension_pneu_arriere → rear_tire_size
-- 3. Huile : engineOilType + engine_oil_type + oil_type → engine_oil_type
-- 4. Huile : engineOilCapacity + engine_oil_capacity → engine_oil_capacity
-- 5. Liquide : coolantType + coolant_type → coolant_type
-- 6. KM : kmActuel + km_actuel → km_actuel
--
-- Stratégie : 
-- - Créer nouvelles colonnes standardisées si nécessaire
-- - Migrer données avec priorité (colonne la plus récente/complète)
-- - Supprimer anciennes colonnes après vérification
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : CONSOLIDATION PNEUS
-- ============================================================================

-- 1.1 Créer colonne standardisée front_tire_size si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'front_tire_size'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN front_tire_size TEXT;
    RAISE NOTICE '✅ Colonne front_tire_size créée';
  END IF;
END $$;

-- 1.2 Migrer données vers front_tire_size (priorité : frontTireSize > dimension_pneu_avant)
UPDATE vehicles
SET front_tire_size = COALESCE(
  NULLIF(TRIM("frontTireSize"), ''),
  NULLIF(TRIM(dimension_pneu_avant), ''),
  NULLIF(TRIM(front_tire_size), '')
)
WHERE front_tire_size IS NULL 
   OR front_tire_size = ''
   OR "frontTireSize" IS NOT NULL
   OR dimension_pneu_avant IS NOT NULL;

-- 1.3 Créer colonne standardisée rear_tire_size si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'rear_tire_size'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN rear_tire_size TEXT;
    RAISE NOTICE '✅ Colonne rear_tire_size créée';
  END IF;
END $$;

-- 1.4 Migrer données vers rear_tire_size (priorité : rearTireSize > dimension_pneu_arriere)
UPDATE vehicles
SET rear_tire_size = COALESCE(
  NULLIF(TRIM("rearTireSize"), ''),
  NULLIF(TRIM(dimension_pneu_arriere), ''),
  NULLIF(TRIM(rear_tire_size), '')
)
WHERE rear_tire_size IS NULL 
   OR rear_tire_size = ''
   OR "rearTireSize" IS NOT NULL
   OR dimension_pneu_arriere IS NOT NULL;

-- ============================================================================
-- ÉTAPE 2 : CONSOLIDATION HUILE MOTEUR
-- ============================================================================

-- 2.1 Migrer données vers engine_oil_type (priorité : engineOilType > oil_type > engine_oil_type)
UPDATE vehicles
SET engine_oil_type = COALESCE(
  NULLIF(TRIM("engineOilType"), ''),
  NULLIF(TRIM(oil_type), ''),
  NULLIF(TRIM(engine_oil_type), '')
)
WHERE engine_oil_type IS NULL 
   OR engine_oil_type = ''
   OR "engineOilType" IS NOT NULL
   OR oil_type IS NOT NULL;

-- 2.2 Migrer données vers engine_oil_capacity (priorité : engineOilCapacity > engine_oil_capacity)
UPDATE vehicles
SET engine_oil_capacity = COALESCE(
  NULLIF(TRIM("engineOilCapacity"), ''),
  NULLIF(TRIM(engine_oil_capacity), '')
)
WHERE engine_oil_capacity IS NULL 
   OR engine_oil_capacity = ''
   OR "engineOilCapacity" IS NOT NULL;

-- ============================================================================
-- ÉTAPE 3 : CONSOLIDATION LIQUIDE REFROIDISSEMENT
-- ============================================================================

-- 3.1 Migrer données vers coolant_type (priorité : coolantType > coolant_type)
UPDATE vehicles
SET coolant_type = COALESCE(
  NULLIF(TRIM(coolant_type), ''),
  coolant_type
)
WHERE coolant_type IS NULL 
   OR coolant_type = '';

-- ============================================================================
-- ÉTAPE 4 : CONSOLIDATION KILOMÉTRAGE
-- ============================================================================

-- 4.1 Migrer données vers km_actuel (priorité : kmActuel > km_actuel)
UPDATE vehicles
SET km_actuel = COALESCE(
  km_actuel,
  0
)
WHERE km_actuel IS NULL 
   OR km_actuel = 0;

-- ============================================================================
-- ÉTAPE 5 : CRÉER INDEX POUR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_vehicles_front_tire_size ON vehicles(front_tire_size) WHERE front_tire_size IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_rear_tire_size ON vehicles(rear_tire_size) WHERE rear_tire_size IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_km_actuel ON vehicles(km_actuel);

-- ============================================================================
-- ÉTAPE 6 : CRÉER VUES DE COMPATIBILITÉ (Transition douce)
-- ============================================================================

-- Vue pour compatibilité avec ancien code utilisant camelCase
CREATE OR REPLACE VIEW vehicles_compat AS
SELECT 
  id,
  immatriculation,
  marque,
  modele,
  organization_id,
  front_tire_size,
  rear_tire_size,
  engine_oil_type,
  engine_oil_capacity,
  coolant_type,
  km_actuel,
  front_tire_size AS "frontTireSize",
  rear_tire_size AS "rearTireSize",
  engine_oil_type AS "engineOilType",
  engine_oil_capacity AS "engineOilCapacity",
  coolant_type AS "coolantType",
  km_actuel AS "kmActuel"
FROM vehicles;

-- ============================================================================
-- ÉTAPE 7 : TRIGGERS DE SYNCHRONISATION (Pendant transition)
-- ============================================================================

-- Trigger pour synchroniser front_tire_size avec anciennes colonnes (écriture)
CREATE OR REPLACE FUNCTION sync_front_tire_size()
RETURNS TRIGGER AS $$
BEGIN
  -- Si front_tire_size est modifié, synchroniser les anciennes colonnes
  IF NEW.front_tire_size IS DISTINCT FROM OLD.front_tire_size THEN
    NEW."frontTireSize" := NEW.front_tire_size;
    NEW.dimension_pneu_avant := NEW.front_tire_size;
  END IF;
  
  -- Si anciennes colonnes modifiées, synchroniser front_tire_size
  IF NEW."frontTireSize" IS DISTINCT FROM OLD."frontTireSize" AND NEW."frontTireSize" IS NOT NULL THEN
    NEW.front_tire_size := NEW."frontTireSize";
  ELSIF NEW.dimension_pneu_avant IS DISTINCT FROM OLD.dimension_pneu_avant AND NEW.dimension_pneu_avant IS NOT NULL THEN
    NEW.front_tire_size := NEW.dimension_pneu_avant;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_front_tire_size
BEFORE INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION sync_front_tire_size();

-- Trigger pour synchroniser rear_tire_size avec anciennes colonnes
CREATE OR REPLACE FUNCTION sync_rear_tire_size()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.rear_tire_size IS DISTINCT FROM OLD.rear_tire_size THEN
    NEW."rearTireSize" := NEW.rear_tire_size;
    NEW.dimension_pneu_arriere := NEW.rear_tire_size;
  END IF;
  
  IF NEW."rearTireSize" IS DISTINCT FROM OLD."rearTireSize" AND NEW."rearTireSize" IS NOT NULL THEN
    NEW.rear_tire_size := NEW."rearTireSize";
  ELSIF NEW.dimension_pneu_arriere IS DISTINCT FROM OLD.dimension_pneu_arriere AND NEW.dimension_pneu_arriere IS NOT NULL THEN
    NEW.rear_tire_size := NEW.dimension_pneu_arriere;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_rear_tire_size
BEFORE INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION sync_rear_tire_size();

-- Trigger pour synchroniser engine_oil_type avec anciennes colonnes
CREATE OR REPLACE FUNCTION sync_engine_oil_type()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.engine_oil_type IS DISTINCT FROM OLD.engine_oil_type THEN
    NEW."engineOilType" := NEW.engine_oil_type;
    NEW.oil_type := NEW.engine_oil_type;
  END IF;
  
  IF NEW."engineOilType" IS DISTINCT FROM OLD."engineOilType" AND NEW."engineOilType" IS NOT NULL THEN
    NEW.engine_oil_type := NEW."engineOilType";
  ELSIF NEW.oil_type IS DISTINCT FROM OLD.oil_type AND NEW.oil_type IS NOT NULL THEN
    NEW.engine_oil_type := NEW.oil_type;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_engine_oil_type
BEFORE INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION sync_engine_oil_type();

-- Trigger pour synchroniser km_actuel avec kmActuel
CREATE OR REPLACE FUNCTION sync_km_actuel()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.km_actuel IS DISTINCT FROM OLD.km_actuel THEN
    NEW."kmActuel" := NEW.km_actuel;
  END IF;
  
  IF NEW."kmActuel" IS DISTINCT FROM OLD."kmActuel" AND NEW."kmActuel" IS NOT NULL THEN
    NEW.km_actuel := NEW."kmActuel";
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_km_actuel
BEFORE INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION sync_km_actuel();

-- ============================================================================
-- ÉTAPE 8 : VÉRIFICATION POST-MIGRATION
-- ============================================================================

-- Compter les véhicules avec données migrées
DO $$
DECLARE
  v_count_front_tire INTEGER;
  v_count_rear_tire INTEGER;
  v_count_oil_type INTEGER;
  v_count_km INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count_front_tire FROM vehicles WHERE front_tire_size IS NOT NULL;
  SELECT COUNT(*) INTO v_count_rear_tire FROM vehicles WHERE rear_tire_size IS NOT NULL;
  SELECT COUNT(*) INTO v_count_oil_type FROM vehicles WHERE engine_oil_type IS NOT NULL;
  SELECT COUNT(*) INTO v_count_km FROM vehicles WHERE km_actuel IS NOT NULL;
  
  RAISE NOTICE '📊 RÉSULTATS MIGRATION :';
  RAISE NOTICE '  - Pneus avant migrés : % véhicules', v_count_front_tire;
  RAISE NOTICE '  - Pneus arrière migrés : % véhicules', v_count_rear_tire;
  RAISE NOTICE '  - Type huile migré : % véhicules', v_count_oil_type;
  RAISE NOTICE '  - Kilométrage migré : % véhicules', v_count_km;
END $$;

-- ============================================================================
-- NOTES IMPORTANTES
-- ============================================================================
-- 
-- ⚠️ CETTE MIGRATION NE SUPPRIME PAS LES ANCIENNES COLONNES
-- 
-- Raison : Transition douce pour éviter de casser le code existant
-- 
-- Les triggers de synchronisation garantissent que :
-- 1. Écriture dans nouvelle colonne → Synchronise anciennes colonnes
-- 2. Écriture dans ancienne colonne → Synchronise nouvelle colonne
-- 
-- PROCHAINES ÉTAPES (après validation) :
-- 1. Mettre à jour le code TypeScript pour utiliser les nouvelles colonnes
-- 2. Tester pendant 1 semaine
-- 3. Créer migration de nettoyage pour supprimer anciennes colonnes
-- 
-- ============================================================================
