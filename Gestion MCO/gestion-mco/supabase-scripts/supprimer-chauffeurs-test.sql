-- ============================================================================
-- SUPPRESSION : TOUS LES CHAUFFEURS DE TEST
-- ============================================================================
-- Ce script supprime tous les chauffeurs de test créés automatiquement
-- ============================================================================

-- DÉSACTIVER RLS TEMPORAIREMENT
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SUPPRIMER LES CHAUFFEURS DE TEST
-- ============================================================================

-- Supprimer les chauffeurs avec nom "Chauffeur" et prénom "Test"
DELETE FROM drivers
WHERE (nom = 'Chauffeur' AND prenom = 'Test')
   OR (nom = 'Chauffeur' AND prenom = 'À compléter')
   OR (nom = 'CHAUFFEUR' AND prenom = 'À COMPLÉTER')
   OR (nom ILIKE 'chauffeur%' AND prenom ILIKE '%test%')
   OR (nom ILIKE 'chauffeur%' AND prenom ILIKE '%compléter%');

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

-- Compter les chauffeurs restants
SELECT 
  'CHAUFFEURS RESTANTS' as etape,
  COUNT(*) as total,
  COUNT(DISTINCT organization_id) as organisations
FROM drivers;

-- Lister les chauffeurs restants par organisation
SELECT 
  o.name as organisation,
  COUNT(d.id) as nombre_chauffeurs,
  STRING_AGG(d.nom || ' ' || d.prenom, ', ') as noms_chauffeurs
FROM organizations o
LEFT JOIN drivers d ON d.organization_id = o.id
GROUP BY o.id, o.name
ORDER BY nombre_chauffeurs DESC;

-- ============================================================================
-- RÉACTIVER RLS
-- ============================================================================

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SUPPRESSION TERMINÉE
-- ============================================================================
-- ✅ Tous les chauffeurs de test ont été supprimés
-- Vous pouvez maintenant créer vos propres chauffeurs dans l'application
-- ============================================================================
