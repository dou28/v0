-- ============================================================================
-- CRÉATION TABLE VEHICLE_HEALTH_SCORES
-- ============================================================================
-- Stocke les scores de santé des véhicules calculés par IA
-- avec recommandations et prédictions
-- ============================================================================

CREATE TABLE IF NOT EXISTS vehicle_health_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Score global
  health_score INTEGER NOT NULL CHECK (health_score >= 0 AND health_score <= 100),
  health_level TEXT NOT NULL CHECK (health_level IN ('excellent', 'good', 'average', 'poor', 'critical')),
  
  -- Scores détaillés
  maintenance_score INTEGER CHECK (maintenance_score >= 0 AND maintenance_score <= 100),
  breakdown_history_score INTEGER CHECK (breakdown_history_score >= 0 AND breakdown_history_score <= 100),
  km_age_ratio_score INTEGER CHECK (km_age_ratio_score >= 0 AND km_age_ratio_score <= 100),
  documents_score INTEGER CHECK (documents_score >= 0 AND documents_score <= 100),
  
  -- Recommandations IA
  ai_recommendations JSONB,
  priority_actions JSONB,
  
  -- Prédictions
  predicted_next_breakdown_km INTEGER,
  predicted_next_breakdown_type TEXT,
  breakdown_probability NUMERIC(5,2) CHECK (breakdown_probability >= 0 AND breakdown_probability <= 100),
  
  -- Métadonnées
  calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  calculated_by TEXT DEFAULT 'groq_ai',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_vehicle_health_scores_vehicle ON vehicle_health_scores(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_health_scores_org ON vehicle_health_scores(organization_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_health_scores_level ON vehicle_health_scores(health_level);
CREATE INDEX IF NOT EXISTS idx_vehicle_health_scores_date ON vehicle_health_scores(calculated_at DESC);

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger mise à jour updated_at
DROP TRIGGER IF EXISTS update_vehicle_health_scores_updated_at ON vehicle_health_scores;
CREATE TRIGGER update_vehicle_health_scores_updated_at
BEFORE UPDATE ON vehicle_health_scores
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Commentaire table
COMMENT ON TABLE vehicle_health_scores IS 
'Scores de santé des véhicules calculés par IA avec recommandations et prédictions';

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ TABLE CRÉÉE AVEC SUCCÈS';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Table : vehicle_health_scores';
  RAISE NOTICE '';
  RAISE NOTICE 'Colonnes principales :';
  RAISE NOTICE '  • health_score (0-100)';
  RAISE NOTICE '  • health_level (excellent/good/average/poor/critical)';
  RAISE NOTICE '  • ai_recommendations (JSONB)';
  RAISE NOTICE '  • predicted_next_breakdown_km';
  RAISE NOTICE '';
  RAISE NOTICE 'Prochaine étape :';
  RAISE NOTICE '  1. Créer composant VehicleHealthScanner.tsx';
  RAISE NOTICE '  2. Intégrer Groq AI pour calcul score';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
END $$;
