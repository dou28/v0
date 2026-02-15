-- ============================================
-- AJOUTER LA COLONNE custom_fields À LA TABLE drivers
-- ============================================

-- Ajouter la colonne custom_fields si elle n'existe pas
ALTER TABLE drivers
ADD COLUMN IF NOT EXISTS custom_fields JSONB DEFAULT '[]'::jsonb;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN drivers.custom_fields IS 'Champs personnalisés définis par les administrateurs pour les chauffeurs';

-- Créer un index GIN pour optimiser les requêtes sur les champs personnalisés
CREATE INDEX IF NOT EXISTS idx_drivers_custom_fields ON drivers USING GIN (custom_fields);

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que la colonne a bien été ajoutée
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'drivers' AND column_name = 'custom_fields';

-- Résultat attendu:
-- column_name    | data_type | column_default
-- custom_fields  | jsonb     | '[]'::jsonb
