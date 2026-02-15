-- ============================================
-- VÉRIFIER LES COLONNES DE MAINTENANCE DANS LA TABLE vehicles
-- ============================================

-- Vérifier toutes les colonnes de maintenance
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'vehicles'
  AND column_name IN (
    'kmActuel',
    'km_actuel',
    'derniere_revision_km',
    'intervalle_revision_km',
    'derniere_distribution_km',
    'intervalle_distribution_km',
    'derniere_courroie_km',
    'intervalle_courroie_km',
    'intervalle_vidange_km',
    'prochaine_vidange_km'
  )
ORDER BY column_name;

-- ============================================
-- VÉRIFIER LES DONNÉES D'UN VÉHICULE EXEMPLE
-- ============================================

-- Afficher les données de maintenance pour tous les véhicules
SELECT 
  immatriculation,
  "kmActuel" as km_actuel,
  derniere_revision_km,
  intervalle_revision_km,
  derniere_distribution_km,
  intervalle_distribution_km,
  derniere_courroie_km,
  intervalle_courroie_km,
  intervalle_vidange_km,
  prochaine_vidange_km,
  CASE 
    WHEN "kmActuel" > 0 AND derniere_revision_km > 0 AND intervalle_revision_km > 0 
    THEN (derniere_revision_km + intervalle_revision_km) - "kmActuel"
    ELSE NULL
  END as km_restants_revision,
  CASE 
    WHEN "kmActuel" > 0 AND prochaine_vidange_km > 0 
    THEN prochaine_vidange_km - "kmActuel"
    ELSE NULL
  END as km_restants_vidange
FROM vehicles
ORDER BY immatriculation;
