-- ============================================================================
-- CRÉATION TRIGGERS RECALCUL AUTOMATIQUE MAINTENANCE
-- ============================================================================
-- Recalcule automatiquement les prochaines échéances maintenance
-- quand le kilométrage actuel change
-- ============================================================================

-- Supprimer ancienne fonction notify_vehicle_update si elle existe
DROP FUNCTION IF EXISTS notify_vehicle_update() CASCADE;

-- Fonction de recalcul automatique
CREATE OR REPLACE FUNCTION recalculate_maintenance_km()
RETURNS TRIGGER AS $$
BEGIN
  -- Recalculer prochaine vidange (tous les 15000 km)
  IF NEW.derniere_vidange_km IS NOT NULL AND NEW.derniere_vidange_km > 0 THEN
    NEW.prochaine_vidange_km := NEW.derniere_vidange_km + 15000;
  ELSIF NEW.km_actuel IS NOT NULL AND NEW.km_actuel > 0 THEN
    -- Si pas de dernière vidange renseignée, calculer depuis km actuel
    NEW.prochaine_vidange_km := NEW.km_actuel + 15000;
  END IF;

  -- Recalculer prochaine révision (tous les 30000 km)
  IF NEW.derniere_revision_km IS NOT NULL AND NEW.derniere_revision_km > 0 THEN
    NEW.prochaine_revision_km := NEW.derniere_revision_km + 30000;
  ELSIF NEW.km_actuel IS NOT NULL AND NEW.km_actuel > 0 THEN
    -- Si pas de dernière révision renseignée, calculer depuis km actuel
    NEW.prochaine_revision_km := NEW.km_actuel + 30000;
  END IF;

  -- Recalculer prochaine distribution (tous les 120000 km)
  IF NEW.derniere_distribution_km IS NOT NULL AND NEW.derniere_distribution_km > 0 THEN
    NEW.prochaine_distribution_km := NEW.derniere_distribution_km + 120000;
  ELSIF NEW.km_actuel IS NOT NULL AND NEW.km_actuel > 0 THEN
    -- Si pas de dernière distribution renseignée, calculer depuis km actuel
    NEW.prochaine_distribution_km := NEW.km_actuel + 120000;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer triggers existants s'ils existent
DROP TRIGGER IF EXISTS trigger_recalculate_maintenance_insert ON vehicles;
DROP TRIGGER IF EXISTS trigger_recalculate_maintenance_update ON vehicles;

-- Trigger sur INSERT (nouveau véhicule)
CREATE TRIGGER trigger_recalculate_maintenance_insert
BEFORE INSERT ON vehicles
FOR EACH ROW
EXECUTE FUNCTION recalculate_maintenance_km();

-- Trigger sur UPDATE (uniquement si km_actuel, derniere_vidange_km ou derniere_revision_km change)
CREATE TRIGGER trigger_recalculate_maintenance_update
BEFORE UPDATE ON vehicles
FOR EACH ROW
WHEN (
  OLD.km_actuel IS DISTINCT FROM NEW.km_actuel OR
  OLD.derniere_vidange_km IS DISTINCT FROM NEW.derniere_vidange_km OR
  OLD.derniere_revision_km IS DISTINCT FROM NEW.derniere_revision_km OR
  OLD.derniere_distribution_km IS DISTINCT FROM NEW.derniere_distribution_km
)
EXECUTE FUNCTION recalculate_maintenance_km();

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ TRIGGERS CRÉÉS AVEC SUCCÈS';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Triggers actifs :';
  RAISE NOTICE '  • trigger_recalculate_maintenance_insert';
  RAISE NOTICE '  • trigger_recalculate_maintenance_update';
  RAISE NOTICE '';
  RAISE NOTICE 'Fonctionnement :';
  RAISE NOTICE '  1. À chaque modification de km_actuel';
  RAISE NOTICE '  2. Les prochaines échéances sont recalculées automatiquement';
  RAISE NOTICE '  3. Vidange : +15000 km';
  RAISE NOTICE '  4. Révision : +30000 km';
  RAISE NOTICE '  5. Distribution : +120000 km';
  RAISE NOTICE '';
  RAISE NOTICE 'Test :';
  RAISE NOTICE '  UPDATE vehicles SET km_actuel = 50000 WHERE id = ''...'';';
  RAISE NOTICE '  → prochaine_vidange_km sera automatiquement 65000';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
END $$;
