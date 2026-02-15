-- ============================================================================
-- DIAGNOSTIC : POURQUOI AUCUN CHAUFFEUR N'A ÉTÉ RECRÉÉ ?
-- ============================================================================
-- Ce script vérifie pourquoi la récupération n'a rien créé
-- ============================================================================

-- 1. DÉSACTIVER RLS POUR VOIR TOUT
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- 2. COMPTER LES CHAUFFEURS EXISTANTS
SELECT 
  'CHAUFFEURS EXISTANTS' as etape,
  COUNT(*) as total
FROM drivers;

-- 3. COMPTER LES ASSIGNATIONS
SELECT 
  'ASSIGNATIONS TOTALES' as etape,
  COUNT(*) as total_assignations,
  COUNT(DISTINCT driver_id) as chauffeurs_uniques_references,
  COUNT(CASE WHEN driver_id IS NULL THEN 1 END) as assignations_sans_driver_id
FROM driver_assignments;

-- 4. VÉRIFIER LES ASSIGNATIONS AVEC driver_id
SELECT 
  'ASSIGNATIONS AVEC driver_id' as etape,
  COUNT(*) as nombre,
  COUNT(DISTINCT driver_id) as chauffeurs_uniques,
  COUNT(DISTINCT organization_id) as organisations
FROM driver_assignments
WHERE driver_id IS NOT NULL;

-- 5. VÉRIFIER SI CES driver_id EXISTENT DANS drivers
SELECT 
  'VÉRIFICATION EXISTENCE' as etape,
  COUNT(DISTINCT da.driver_id) as driver_ids_dans_assignations,
  COUNT(DISTINCT d.id) as driver_ids_existants,
  COUNT(DISTINCT CASE WHEN d.id IS NULL THEN da.driver_id END) as driver_ids_manquants
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL;

-- 6. LISTER LES driver_id QUI N'EXISTENT PAS
SELECT 
  'DRIVER_IDS MANQUANTS' as etape,
  da.driver_id,
  da.organization_id,
  COUNT(*) as nombre_assignations,
  MIN(da.assignment_date) as premiere_assignation
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
  AND d.id IS NULL  -- N'existe pas
GROUP BY da.driver_id, da.organization_id
ORDER BY premiere_assignation DESC;

-- 7. VÉRIFIER LES organization_id NULL
SELECT 
  'PROBLÈME organization_id' as etape,
  COUNT(*) as assignations_avec_org_null
FROM driver_assignments
WHERE driver_id IS NOT NULL
  AND organization_id IS NULL;

-- 8. LISTER TOUTES LES ASSIGNATIONS (échantillon)
SELECT 
  'ÉCHANTILLON ASSIGNATIONS' as etape,
  id,
  driver_id,
  vehicle_id,
  organization_id,
  assignment_date,
  status
FROM driver_assignments
ORDER BY assignment_date DESC
LIMIT 10;

-- 9. RÉACTIVER RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- INTERPRÉTATION
-- ============================================================================
-- Si "driver_ids_manquants" = 0 :
--   → Tous les chauffeurs référencés existent déjà
--   → Les chauffeurs ont peut-être été supprimés différemment
--
-- Si "driver_ids_manquants" > 0 mais "assignations_avec_org_null" > 0 :
--   → Les assignations n'ont pas d'organization_id
--   → Le script ne peut pas recréer sans organization_id
--
-- Si "assignations_sans_driver_id" = total :
--   → Aucune assignation n'a de driver_id
--   → Les chauffeurs ont été supprimés et les références aussi
-- ============================================================================
