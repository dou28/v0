-- ============================================================================
-- Ajout de la colonne technical_json à la table vehicles
-- Description: Colonne JSONB pour stocker les données techniques non standard
-- ============================================================================

-- Ajouter la colonne technical_json de type JSONB
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS technical_json JSONB DEFAULT '{}'::jsonb;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN vehicles.technical_json IS 'Données techniques non standard (dates vidange, tachygraphe, extincteur, etc.)';

-- Créer un index GIN pour améliorer les performances des requêtes JSONB
CREATE INDEX IF NOT EXISTS idx_vehicles_technical_json ON vehicles USING GIN (technical_json);

-- Vérifier que la colonne a été ajoutée
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name = 'technical_json';
