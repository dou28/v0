-- ============================================================================
-- Ajout de la colonne technical_json à la table drivers
-- Description: Colonne JSONB pour stocker les données techniques non standard (SISTEL, etc.)
-- ============================================================================

-- Ajouter la colonne technical_json de type JSONB
ALTER TABLE drivers
ADD COLUMN IF NOT EXISTS technical_json JSONB DEFAULT '{}'::jsonb;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN drivers.technical_json IS 'Données techniques non standard (SISTEL, etc.)';

-- Créer un index GIN pour améliorer les performances des requêtes JSONB
CREATE INDEX IF NOT EXISTS idx_drivers_technical_json ON drivers USING GIN (technical_json);
