-- ============================================================================
-- AJOUT COLONNES AFFICHAGE VÉHICULES
-- ============================================================================
-- Ajoute couleur, année, finition pour identification visuelle
-- ============================================================================

-- Ajouter colonne couleur
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'couleur'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN couleur TEXT;
    RAISE NOTICE '✅ Colonne couleur créée';
  ELSE
    RAISE NOTICE '⚠️ Colonne couleur existe déjà';
  END IF;
END $$;

-- Ajouter colonne année
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'annee'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN annee TEXT;
    RAISE NOTICE '✅ Colonne annee créée';
  ELSE
    RAISE NOTICE '⚠️ Colonne annee existe déjà';
  END IF;
END $$;

-- Ajouter colonne finition
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'finition'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN finition TEXT;
    RAISE NOTICE '✅ Colonne finition créée';
  ELSE
    RAISE NOTICE '⚠️ Colonne finition existe déjà';
  END IF;
END $$;

-- Créer index pour performance
CREATE INDEX IF NOT EXISTS idx_vehicles_couleur ON vehicles(couleur) WHERE couleur IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_annee ON vehicles(annee) WHERE annee IS NOT NULL;

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ COLONNES AJOUTÉES AVEC SUCCÈS';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Colonnes disponibles :';
  RAISE NOTICE '  • couleur (TEXT)';
  RAISE NOTICE '  • annee (TEXT)';
  RAISE NOTICE '  • finition (TEXT)';
  RAISE NOTICE '';
  RAISE NOTICE 'Prochaine étape :';
  RAISE NOTICE '  1. Remplir ces colonnes dans le Dashboard';
  RAISE NOTICE '  2. Tester le Bot Telegram';
  RAISE NOTICE '';
  RAISE NOTICE 'Le Bot affichera maintenant :';
  RAISE NOTICE '  "Volkswagen Passat bleue 2020"';
  RAISE NOTICE '  au lieu de "CL-422-FB"';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
END $$;
