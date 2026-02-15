-- ============================================
-- AJOUTER LA COLONNE date_releve_km À LA TABLE vehicles
-- ============================================

-- Ajouter la colonne date_releve_km si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS date_releve_km TEXT;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN vehicles.date_releve_km IS 'Date de relevé du kilométrage';

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que la colonne a bien été ajoutée
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name = 'date_releve_km';

-- Résultat attendu:
-- column_name     | data_type | column_default
-- date_releve_km  | text      | NULL
