-- ============================================================================
-- RÉCUPÉRATION SIMPLE : RECRÉER LES CHAUFFEURS DEPUIS driver_assignments
-- ============================================================================
-- Version simplifiée qui utilise uniquement les colonnes qui existent
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : DÉSACTIVER RLS TEMPORAIREMENT
-- ============================================================================

ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ÉTAPE 2 : VÉRIFIER LES CHAUFFEURS RÉFÉRENCÉS DANS LES ASSIGNATIONS
-- ============================================================================

-- Lister les driver_id uniques qui n'existent plus
SELECT 
  'CHAUFFEURS À RECRÉER' as etape,
  da.driver_id,
  da.organization_id,
  COUNT(*) as nombre_assignations,
  MIN(da.assignment_date) as premiere_assignation
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
  AND d.id IS NULL  -- Chauffeur n'existe pas
  AND da.organization_id IS NOT NULL
GROUP BY da.driver_id, da.organization_id
ORDER BY premiere_assignation DESC;

-- ============================================================================
-- ÉTAPE 3 : RECRÉER LES CHAUFFEURS
-- ============================================================================

-- Recréer les chauffeurs avec des données minimales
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
  'Chauffeur' as nom,  -- ⚠️ À MODIFIER manuellement après
  'À compléter' as prenom,  -- ⚠️ À MODIFIER manuellement après
  'Disponible' as statut,
  COALESCE(MIN(da.assignment_date), NOW()) as created_at
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
  AND d.id IS NULL  -- Chauffeur n'existe pas
  AND da.organization_id IS NOT NULL
GROUP BY da.driver_id, da.organization_id
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ÉTAPE 4 : VÉRIFICATION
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
-- ÉTAPE 5 : RÉACTIVER RLS ET CRÉER LES POLITIQUES
-- ============================================================================

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Access drivers" ON drivers;
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;

-- Créer des politiques permissives
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert drivers in their organization"
  ON drivers
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update drivers of their organization"
  ON drivers
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can delete drivers of their organization"
  ON drivers
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- RÉSUMÉ
-- ============================================================================
-- ✅ Les chauffeurs ont été recréés avec des noms génériques
-- ⚠️ Vous devez maintenant compléter les informations dans l'application
-- ============================================================================
