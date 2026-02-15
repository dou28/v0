-- ============================================================================
-- RÉCUPÉRATION : RECRÉER LES CHAUFFEURS DEPUIS driver_assignments
-- ============================================================================
-- Si les chauffeurs ont été supprimés mais que driver_assignments contient
-- encore les références, ce script peut aider à les recréer
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : VÉRIFIER LES DONNÉES DISPONIBLES
-- ============================================================================

-- Lister les driver_id uniques dans les assignations
SELECT 
  'CHAUFFEURS RÉFÉRENCÉS' as etape,
  driver_id,
  organization_id,
  COUNT(*) as nombre_assignations,
  MIN(assignment_date) as premiere_assignation,
  MAX(assignment_date) as derniere_assignation
FROM driver_assignments
WHERE driver_id IS NOT NULL
GROUP BY driver_id, organization_id
ORDER BY premiere_assignation DESC;

-- ============================================================================
-- ÉTAPE 2 : VÉRIFIER SI CES CHAUFFEURS EXISTENT ENCORE
-- ============================================================================

-- Désactiver RLS temporairement
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- Vérifier l'existence
SELECT 
  'VÉRIFICATION EXISTENCE' as etape,
  da.driver_id,
  CASE 
    WHEN d.id IS NOT NULL THEN '✅ EXISTE'
    ELSE '❌ SUPPRIMÉ - À RECRÉER'
  END as statut,
  da.organization_id,
  COUNT(*) as nombre_assignations
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
GROUP BY da.driver_id, da.organization_id, d.id
ORDER BY statut, da.driver_id;

-- ============================================================================
-- ÉTAPE 3 : RECRÉER LES CHAUFFEURS SUPPRIMÉS
-- ============================================================================

-- ATTENTION : Ce script recrée les chauffeurs avec des données minimales
-- Vous devrez compléter les informations manuellement après

-- Recréer les chauffeurs qui n'existent plus
INSERT INTO drivers (
  id,
  organization_id,
  nom,
  prenom,
  statut,
  created_at
)
SELECT DISTINCT
  da.driver_id,
  da.organization_id,
  'CHAUFFEUR' as nom,  -- ⚠️ À MODIFIER avec le vrai nom si disponible
  'À COMPLÉTER' as prenom,  -- ⚠️ À MODIFIER avec le vrai prénom si disponible
  'Disponible' as statut,
  COALESCE(MIN(da.assignment_date), NOW()) as created_at
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
  AND d.id IS NULL  -- Chauffeur n'existe pas
  AND da.organization_id IS NOT NULL
GROUP BY da.driver_id, da.organization_id
ON CONFLICT (id) DO NOTHING;  -- Ne pas écraser si existe déjà

-- ============================================================================
-- ÉTAPE 4 : VÉRIFICATION POST-RÉCUPÉRATION
-- ============================================================================

-- Compter les chauffeurs recréés
SELECT 
  'RÉCUPÉRATION TERMINÉE' as etape,
  COUNT(*) as total_chauffeurs,
  COUNT(DISTINCT organization_id) as organisations
FROM drivers;

-- Lister les chauffeurs recréés
SELECT 
  id,
  nom,
  prenom,
  organization_id,
  statut,
  created_at
FROM drivers
ORDER BY created_at DESC
LIMIT 20;

-- ============================================================================
-- ÉTAPE 5 : RÉACTIVER RLS
-- ============================================================================

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Recréer les politiques RLS permissives
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
CREATE POLICY "Users can insert drivers in their organization"
  ON drivers
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
CREATE POLICY "Users can update drivers of their organization"
  ON drivers
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;
CREATE POLICY "Users can delete drivers of their organization"
  ON drivers
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- IMPORTANT : APRÈS RÉCUPÉRATION
-- ============================================================================
-- Les chauffeurs ont été recréés avec des noms génériques.
-- Vous devez maintenant :
-- 1. Aller dans l'application
-- 2. Modifier chaque chauffeur pour mettre les vraies informations
-- 3. Ou utiliser un script SQL pour mettre à jour depuis vos données
-- ============================================================================
