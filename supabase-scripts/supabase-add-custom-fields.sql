-- ============================================
-- AJOUTER LA COLONNE customFields À LA TABLE vehicles
-- ============================================

-- 1. Ajouter la colonne customFields de type JSONB
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS custom_fields JSONB DEFAULT '[]'::jsonb;

-- 2. Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN vehicles.custom_fields IS 'Champs personnalisés définis par les administrateurs (format: [{id, label, value}])';

-- 3. Créer un index pour améliorer les performances des requêtes
CREATE INDEX IF NOT EXISTS idx_vehicles_custom_fields ON vehicles USING GIN (custom_fields);

-- 4. Vérifier que la colonne a été ajoutée
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name = 'custom_fields';

-- ============================================
-- EXEMPLE DE DONNÉES
-- ============================================

-- Exemple: Ajouter des champs personnalisés à un véhicule existant
-- UPDATE vehicles
-- SET custom_fields = '[
--   {"id": "custom-1", "label": "Couleur", "value": "Bleu"},
--   {"id": "custom-2", "label": "Propriétaire", "value": "Société X"}
-- ]'::jsonb
-- WHERE immatriculation = 'AB-123-CD';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
