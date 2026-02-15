-- ============================================================================
-- MIGRATION : RECALCUL AUTOMATIQUE MAINTENANCE
-- ============================================================================
-- Objectif : Calculer automatiquement prochaine_vidange_km et autres échéances
--            dès qu'un kilométrage ou intervalle est modifié
--
-- Déclencheurs :
-- - Modification de km_actuel
-- - Modification de derniere_vidange_km
-- - Modification de intervalle_vidange_km
-- - Modification de derniere_revision_km, derniere_distribution_km, etc.
--
-- Calculs :
-- - prochaine_vidange_km = derniere_vidange_km + intervalle_vidange_km
-- - prochaine_revision_km = derniere_revision_km + intervalle_revision_km
-- - prochaine_distribution_km = derniere_distribution_km + intervalle_distribution_km
-- - prochaine_courroie_km = derniere_courroie_km + intervalle_courroie_km
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : AJOUTER COLONNES PROCHAINES INTERVENTIONS
-- ============================================================================

-- Ajouter prochaine_revision_km si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'prochaine_revision_km'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_revision_km INTEGER;
    RAISE NOTICE '✅ Colonne prochaine_revision_km créée';
  END IF;
END $$;

-- Ajouter prochaine_distribution_km si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'prochaine_distribution_km'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_distribution_km INTEGER;
    RAISE NOTICE '✅ Colonne prochaine_distribution_km créée';
  END IF;
END $$;

-- Ajouter prochaine_courroie_km si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'prochaine_courroie_km'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_courroie_km INTEGER;
    RAISE NOTICE '✅ Colonne prochaine_courroie_km créée';
  END IF;
END $$;

-- ============================================================================
-- ÉTAPE 2 : FONCTION DE CALCUL AUTOMATIQUE
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_next_maintenance()
RETURNS TRIGGER AS $$
DECLARE
  v_km_actuel INTEGER;
  v_derniere_vidange INTEGER;
  v_intervalle_vidange INTEGER;
  v_derniere_revision INTEGER;
  v_intervalle_revision INTEGER;
  v_derniere_distribution INTEGER;
  v_intervalle_distribution INTEGER;
  v_derniere_courroie INTEGER;
  v_intervalle_courroie INTEGER;
BEGIN
  -- Récupérer les valeurs (gérer NULL)
  v_km_actuel := COALESCE(NEW.km_actuel, NEW."kmActuel", 0);
  v_derniere_vidange := COALESCE(NEW.derniere_vidange_km, 0);
  v_intervalle_vidange := COALESCE(NEW.intervalle_vidange_km, 0);
  v_derniere_revision := COALESCE(NEW.derniere_revision_km, 0);
  v_intervalle_revision := COALESCE(NEW.intervalle_revision_km, 0);
  v_derniere_distribution := COALESCE(NEW.derniere_distribution_km, 0);
  v_intervalle_distribution := COALESCE(NEW.intervalle_distribution_km, 0);
  v_derniere_courroie := COALESCE(NEW.derniere_courroie_km, 0);
  v_intervalle_courroie := COALESCE(NEW.intervalle_courroie_km, 0);

  -- ========================================================================
  -- CALCUL PROCHAINE VIDANGE
  -- ========================================================================
  IF v_intervalle_vidange > 0 THEN
    IF v_derniere_vidange > 0 THEN
      -- Cas normal : dernière vidange connue
      NEW.prochaine_vidange_km := v_derniere_vidange + v_intervalle_vidange;
    ELSE
      -- Cas initial : pas de dernière vidange, calculer depuis km actuel
      NEW.prochaine_vidange_km := v_km_actuel + v_intervalle_vidange;
    END IF;
  ELSE
    NEW.prochaine_vidange_km := NULL;
  END IF;

  -- ========================================================================
  -- CALCUL PROCHAINE RÉVISION
  -- ========================================================================
  IF v_intervalle_revision > 0 THEN
    IF v_derniere_revision > 0 THEN
      NEW.prochaine_revision_km := v_derniere_revision + v_intervalle_revision;
    ELSE
      NEW.prochaine_revision_km := v_km_actuel + v_intervalle_revision;
    END IF;
  ELSE
    NEW.prochaine_revision_km := NULL;
  END IF;

  -- ========================================================================
  -- CALCUL PROCHAINE DISTRIBUTION
  -- ========================================================================
  IF v_intervalle_distribution > 0 THEN
    IF v_derniere_distribution > 0 THEN
      NEW.prochaine_distribution_km := v_derniere_distribution + v_intervalle_distribution;
    ELSE
      NEW.prochaine_distribution_km := v_km_actuel + v_intervalle_distribution;
    END IF;
  ELSE
    NEW.prochaine_distribution_km := NULL;
  END IF;

  -- ========================================================================
  -- CALCUL PROCHAINE COURROIE
  -- ========================================================================
  IF v_intervalle_courroie > 0 THEN
    IF v_derniere_courroie > 0 THEN
      NEW.prochaine_courroie_km := v_derniere_courroie + v_intervalle_courroie;
    ELSE
      NEW.prochaine_courroie_km := v_km_actuel + v_intervalle_courroie;
    END IF;
  ELSE
    NEW.prochaine_courroie_km := NULL;
  END IF;

  -- ========================================================================
  -- DÉTECTION MAINTENANCE EN RETARD (Logging)
  -- ========================================================================
  IF NEW.prochaine_vidange_km IS NOT NULL AND v_km_actuel > NEW.prochaine_vidange_km THEN
    RAISE NOTICE '⚠️ Véhicule % : Vidange en retard (% km dépassés)', 
      NEW.immatriculation, 
      v_km_actuel - NEW.prochaine_vidange_km;
  END IF;

  IF NEW.prochaine_revision_km IS NOT NULL AND v_km_actuel > NEW.prochaine_revision_km THEN
    RAISE NOTICE '⚠️ Véhicule % : Révision en retard (% km dépassés)', 
      NEW.immatriculation, 
      v_km_actuel - NEW.prochaine_revision_km;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 3 : CRÉER TRIGGER
-- ============================================================================

DROP TRIGGER IF EXISTS trigger_calculate_next_maintenance ON vehicles;

CREATE TRIGGER trigger_calculate_next_maintenance
BEFORE INSERT OR UPDATE OF 
  km_actuel, 
  "kmActuel",
  derniere_vidange_km,
  intervalle_vidange_km,
  derniere_revision_km,
  intervalle_revision_km,
  derniere_distribution_km,
  intervalle_distribution_km,
  derniere_courroie_km,
  intervalle_courroie_km
ON vehicles
FOR EACH ROW
EXECUTE FUNCTION calculate_next_maintenance();

-- ============================================================================
-- ÉTAPE 4 : RECALCULER POUR VÉHICULES EXISTANTS
-- ============================================================================

-- Forcer le recalcul pour tous les véhicules existants
UPDATE vehicles
SET km_actuel = COALESCE(km_actuel, "kmActuel", 0)
WHERE id IS NOT NULL;

-- ============================================================================
-- ÉTAPE 5 : CRÉER INDEX POUR ALERTES
-- ============================================================================

-- Index pour rechercher rapidement les véhicules nécessitant une maintenance
CREATE INDEX IF NOT EXISTS idx_vehicles_maintenance_overdue 
ON vehicles(km_actuel, prochaine_vidange_km) 
WHERE prochaine_vidange_km IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vehicles_revision_overdue 
ON vehicles(km_actuel, prochaine_revision_km) 
WHERE prochaine_revision_km IS NOT NULL;

-- ============================================================================
-- ÉTAPE 6 : CRÉER VUE POUR ALERTES MAINTENANCE
-- ============================================================================

CREATE OR REPLACE VIEW vehicles_maintenance_alerts AS
SELECT 
  v.id,
  v.immatriculation,
  v.marque,
  v.modele,
  v.organization_id,
  v.km_actuel,
  
  -- Vidange
  v.prochaine_vidange_km,
  CASE 
    WHEN v.prochaine_vidange_km IS NULL THEN NULL
    WHEN v.km_actuel >= v.prochaine_vidange_km THEN 'OVERDUE'
    WHEN v.km_actuel >= (v.prochaine_vidange_km - 1000) THEN 'WARNING'
    ELSE 'OK'
  END AS vidange_status,
  CASE 
    WHEN v.prochaine_vidange_km IS NOT NULL 
    THEN v.prochaine_vidange_km - v.km_actuel 
    ELSE NULL 
  END AS vidange_km_restants,
  
  -- Révision
  v.prochaine_revision_km,
  CASE 
    WHEN v.prochaine_revision_km IS NULL THEN NULL
    WHEN v.km_actuel >= v.prochaine_revision_km THEN 'OVERDUE'
    WHEN v.km_actuel >= (v.prochaine_revision_km - 2000) THEN 'WARNING'
    ELSE 'OK'
  END AS revision_status,
  CASE 
    WHEN v.prochaine_revision_km IS NOT NULL 
    THEN v.prochaine_revision_km - v.km_actuel 
    ELSE NULL 
  END AS revision_km_restants,
  
  -- Distribution
  v.prochaine_distribution_km,
  CASE 
    WHEN v.prochaine_distribution_km IS NULL THEN NULL
    WHEN v.km_actuel >= v.prochaine_distribution_km THEN 'OVERDUE'
    WHEN v.km_actuel >= (v.prochaine_distribution_km - 5000) THEN 'WARNING'
    ELSE 'OK'
  END AS distribution_status,
  CASE 
    WHEN v.prochaine_distribution_km IS NOT NULL 
    THEN v.prochaine_distribution_km - v.km_actuel 
    ELSE NULL 
  END AS distribution_km_restants,
  
  -- Courroie
  v.prochaine_courroie_km,
  CASE 
    WHEN v.prochaine_courroie_km IS NULL THEN NULL
    WHEN v.km_actuel >= v.prochaine_courroie_km THEN 'OVERDUE'
    WHEN v.km_actuel >= (v.prochaine_courroie_km - 3000) THEN 'WARNING'
    ELSE 'OK'
  END AS courroie_status,
  CASE 
    WHEN v.prochaine_courroie_km IS NOT NULL 
    THEN v.prochaine_courroie_km - v.km_actuel 
    ELSE NULL 
  END AS courroie_km_restants

FROM vehicles v
WHERE v.km_actuel IS NOT NULL;

-- ============================================================================
-- ÉTAPE 7 : FONCTION HELPER POUR OBTENIR ALERTES
-- ============================================================================

CREATE OR REPLACE FUNCTION get_maintenance_alerts(p_organization_id UUID)
RETURNS TABLE (
  vehicle_id UUID,
  immatriculation TEXT,
  marque TEXT,
  modele TEXT,
  alert_type TEXT,
  alert_severity TEXT,
  km_restants INTEGER,
  message TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    v.id,
    v.immatriculation,
    v.marque,
    v.modele,
    'VIDANGE'::TEXT,
    v.vidange_status,
    v.vidange_km_restants,
    CASE 
      WHEN v.vidange_status = 'OVERDUE' 
      THEN 'Vidange en retard de ' || ABS(v.vidange_km_restants) || ' km'
      WHEN v.vidange_status = 'WARNING' 
      THEN 'Vidange dans ' || v.vidange_km_restants || ' km'
      ELSE NULL
    END
  FROM vehicles_maintenance_alerts v
  WHERE v.organization_id = p_organization_id
    AND v.vidange_status IN ('OVERDUE', 'WARNING')
  
  UNION ALL
  
  SELECT 
    v.id,
    v.immatriculation,
    v.marque,
    v.modele,
    'RÉVISION'::TEXT,
    v.revision_status,
    v.revision_km_restants,
    CASE 
      WHEN v.revision_status = 'OVERDUE' 
      THEN 'Révision en retard de ' || ABS(v.revision_km_restants) || ' km'
      WHEN v.revision_status = 'WARNING' 
      THEN 'Révision dans ' || v.revision_km_restants || ' km'
      ELSE NULL
    END
  FROM vehicles_maintenance_alerts v
  WHERE v.organization_id = p_organization_id
    AND v.revision_status IN ('OVERDUE', 'WARNING')
  
  UNION ALL
  
  SELECT 
    v.id,
    v.immatriculation,
    v.marque,
    v.modele,
    'DISTRIBUTION'::TEXT,
    v.distribution_status,
    v.distribution_km_restants,
    CASE 
      WHEN v.distribution_status = 'OVERDUE' 
      THEN 'Distribution en retard de ' || ABS(v.distribution_km_restants) || ' km'
      WHEN v.distribution_status = 'WARNING' 
      THEN 'Distribution dans ' || v.distribution_km_restants || ' km'
      ELSE NULL
    END
  FROM vehicles_maintenance_alerts v
  WHERE v.organization_id = p_organization_id
    AND v.distribution_status IN ('OVERDUE', 'WARNING')
  
  ORDER BY alert_severity DESC, km_restants ASC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 8 : VÉRIFICATION POST-MIGRATION
-- ============================================================================

DO $$
DECLARE
  v_count_vidange INTEGER;
  v_count_revision INTEGER;
  v_count_distribution INTEGER;
  v_count_overdue INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count_vidange 
  FROM vehicles WHERE prochaine_vidange_km IS NOT NULL;
  
  SELECT COUNT(*) INTO v_count_revision 
  FROM vehicles WHERE prochaine_revision_km IS NOT NULL;
  
  SELECT COUNT(*) INTO v_count_distribution 
  FROM vehicles WHERE prochaine_distribution_km IS NOT NULL;
  
  SELECT COUNT(*) INTO v_count_overdue 
  FROM vehicles_maintenance_alerts 
  WHERE vidange_status = 'OVERDUE' 
     OR revision_status = 'OVERDUE' 
     OR distribution_status = 'OVERDUE';
  
  RAISE NOTICE '📊 RÉSULTATS CALCUL MAINTENANCE :';
  RAISE NOTICE '  - Prochaines vidanges calculées : % véhicules', v_count_vidange;
  RAISE NOTICE '  - Prochaines révisions calculées : % véhicules', v_count_revision;
  RAISE NOTICE '  - Prochaines distributions calculées : % véhicules', v_count_distribution;
  RAISE NOTICE '  - ⚠️ Maintenances en retard : % véhicules', v_count_overdue;
END $$;

-- ============================================================================
-- NOTES IMPORTANTES
-- ============================================================================
--
-- ✅ CALCUL AUTOMATIQUE ACTIVÉ
--
-- Le trigger se déclenche automatiquement sur :
-- - INSERT : Nouveau véhicule → Calcul initial
-- - UPDATE : Modification km ou intervalles → Recalcul
--
-- UTILISATION :
--
-- 1. Dashboard : Afficher alertes avec get_maintenance_alerts(org_id)
-- 2. Bot Telegram : Interroger vehicles_maintenance_alerts
-- 3. Alertes automatiques : Utiliser validity-alerts Edge Function
--
-- EXEMPLE REQUÊTE :
-- SELECT * FROM get_maintenance_alerts('uuid-org-id');
--
-- ============================================================================
