-- ============================================
-- AJOUTER LES COLONNES finition, couleur ET attelage À LA TABLE vehicles
-- ============================================

-- Ajouter la colonne finition si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS finition TEXT;

-- Ajouter la colonne couleur si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS couleur TEXT;

-- Ajouter la colonne attelage si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS attelage BOOLEAN DEFAULT false;

-- Ajouter des commentaires pour documenter les colonnes
COMMENT ON COLUMN vehicles.finition IS 'Finition du véhicule (ex: GTI, Sport, Executive)';
COMMENT ON COLUMN vehicles.couleur IS 'Couleur du véhicule (ex: Noir, Blanc, Gris)';
COMMENT ON COLUMN vehicles.attelage IS 'Véhicule équipé d''un attelage (true/false)';

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que les colonnes ont bien été ajoutées
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name IN ('finition', 'couleur', 'attelage');

-- Résultat attendu:
-- column_name | data_type | column_default
-- finition    | text      | NULL
-- couleur     | text      | NULL
-- attelage    | boolean   | false
