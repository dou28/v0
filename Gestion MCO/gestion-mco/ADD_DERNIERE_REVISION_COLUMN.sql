-- ============================================================================
-- AJOUT COLONNE DERNIERE_REVISION_KM
-- ============================================================================
-- Ajoute la colonne manquante pour tracker la dernière révision effectuée
-- ============================================================================

-- Ajouter colonne derniere_revision_km
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'derniere_revision_km'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN derniere_revision_km INTEGER DEFAULT 0;
    RAISE NOTICE '✅ Colonne derniere_revision_km créée';
  ELSE
    RAISE NOTICE '⚠️ Colonne derniere_revision_km existe déjà';
  END IF;
END $$;

-- Créer index pour performance
CREATE INDEX IF NOT EXISTS idx_vehicles_derniere_revision 
ON vehicles(derniere_revision_km) 
WHERE derniere_revision_km IS NOT NULL;

-- Ajouter commentaire
COMMENT ON COLUMN vehicles.derniere_revision_km IS 
'Kilométrage de la dernière révision effectuée';

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ COLONNE AJOUTÉE AVEC SUCCÈS';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Colonne disponible :';
  RAISE NOTICE '  • derniere_revision_km (INTEGER)';
  RAISE NOTICE '';
  RAISE NOTICE 'Prochaine étape :';
  RAISE NOTICE '  1. Exécuter CREATE_AUTO_RECALCULATE_TRIGGERS.sql';
  RAISE NOTICE '  2. Tester le recalcul automatique';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
END $$;
