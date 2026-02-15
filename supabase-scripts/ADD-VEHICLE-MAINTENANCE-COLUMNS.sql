-- ============================================
-- AJOUTER LES COLONNES DE MAINTENANCE À LA TABLE vehicles
-- ============================================
-- Ce script ajoute toutes les colonnes nécessaires pour la gestion de la maintenance
-- Kilométrages des dernières interventions et intervalles d'entretien

-- Kilométrages des dernières interventions
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS derniere_revision_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS derniere_distribution_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS derniere_courroie_km INTEGER DEFAULT 0;

-- Intervalles d'entretien
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS intervalle_revision_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS intervalle_distribution_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS intervalle_courroie_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS intervalle_vidange_km INTEGER DEFAULT 0;

ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS prochaine_vidange_km INTEGER DEFAULT 0;

-- Ajouter des commentaires pour documenter les colonnes
COMMENT ON COLUMN vehicles.derniere_revision_km IS 'Kilométrage de la dernière révision';
COMMENT ON COLUMN vehicles.derniere_distribution_km IS 'Kilométrage de la dernière distribution';
COMMENT ON COLUMN vehicles.derniere_courroie_km IS 'Kilométrage de la dernière courroie accessoire';
COMMENT ON COLUMN vehicles.intervalle_revision_km IS 'Intervalle pour les révisions (ex: 15000 km)';
COMMENT ON COLUMN vehicles.intervalle_distribution_km IS 'Intervalle pour la distribution (ex: 100000 km)';
COMMENT ON COLUMN vehicles.intervalle_courroie_km IS 'Intervalle pour la courroie (ex: 60000 km)';
COMMENT ON COLUMN vehicles.intervalle_vidange_km IS 'Intervalle pour la vidange (ex: 15000 km)';
COMMENT ON COLUMN vehicles.prochaine_vidange_km IS 'Kilométrage de la prochaine vidange prévue';

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que toutes les colonnes ont bien été ajoutées
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name IN (
  'derniere_revision_km',
  'derniere_distribution_km',
  'derniere_courroie_km',
  'intervalle_revision_km',
  'intervalle_distribution_km',
  'intervalle_courroie_km',
  'intervalle_vidange_km',
  'prochaine_vidange_km'
)
ORDER BY column_name;

-- Résultat attendu: 8 lignes avec toutes les colonnes listées ci-dessus
