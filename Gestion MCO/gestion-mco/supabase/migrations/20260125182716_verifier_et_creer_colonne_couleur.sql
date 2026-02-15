-- ============================================================================
-- VÉRIFICATION ET CRÉATION COLONNE COULEUR (Test 7b)
-- ============================================================================
-- Ce script vérifie si la colonne couleur existe dans vehicles
-- Et la crée si elle n'existe pas
-- ============================================================================

-- 1. Vérifier si la colonne existe
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
    AND column_name = 'couleur'
  ) THEN
    -- Créer la colonne si elle n'existe pas
    ALTER TABLE vehicles ADD COLUMN couleur TEXT;
    RAISE NOTICE '✅ Colonne couleur créée dans la table vehicles';
  ELSE
    RAISE NOTICE '✅ Colonne couleur existe déjà dans la table vehicles';
  END IF;
END $$;

-- 2. Vérification finale
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name = 'couleur';

