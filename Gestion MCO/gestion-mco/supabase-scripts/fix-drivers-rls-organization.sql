-- ============================================================================
-- CORRECTION RLS TABLE drivers - Filtrage par organization_id
-- ============================================================================
-- Le problème : La politique actuelle permet à tous les utilisateurs authentifiés
-- de voir TOUS les chauffeurs, mais la requête filtre par organization_id.
-- Si les données ne s'affichent pas, c'est probablement un problème de RLS.
-- ============================================================================

-- 1. Vérifier l'état actuel des politiques
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'drivers';

-- 2. Supprimer l'ancienne politique permissive
DROP POLICY IF EXISTS "Access drivers" ON drivers;

-- 3. Créer des politiques RLS qui filtrent par organization_id
-- Les utilisateurs ne voient que les chauffeurs de leurs organisations

-- Politique SELECT : Voir les chauffeurs de son organisation
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    -- Fallback : si organization_members n'existe pas, utiliser user_organization_access
    organization_id IN (
      SELECT organization_id
      FROM user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    -- Fallback ultime : si l'utilisateur est admin, voir toutes les orgs
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  );

-- Politique INSERT : Créer des chauffeurs dans son organisation
CREATE POLICY "Users can insert drivers in their organization"
  ON drivers
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    organization_id IN (
      SELECT organization_id
      FROM user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  );

-- Politique UPDATE : Modifier les chauffeurs de son organisation
CREATE POLICY "Users can update drivers of their organization"
  ON drivers
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    organization_id IN (
      SELECT organization_id
      FROM user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    organization_id IN (
      SELECT organization_id
      FROM user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  );

-- Politique DELETE : Supprimer les chauffeurs de son organisation
CREATE POLICY "Users can delete drivers of their organization"
  ON drivers
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    organization_id IN (
      SELECT organization_id
      FROM user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  );

-- 4. Vérifier que RLS est bien activé
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- 5. Vérification finale des politiques
SELECT 
  policyname,
  cmd,
  CASE 
    WHEN qual IS NOT NULL THEN 'USING: ' || qual
    ELSE 'Pas de condition USING'
  END as condition_using,
  CASE 
    WHEN with_check IS NOT NULL THEN 'WITH CHECK: ' || with_check
    ELSE 'Pas de condition WITH CHECK'
  END as condition_with_check
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY policyname;

-- 6. Test : Compter les chauffeurs visibles pour l'utilisateur actuel
-- (Cette requête simule ce que fait l'application)
SELECT 
  COUNT(*) as drivers_visibles,
  COUNT(DISTINCT organization_id) as organisations_visibles
FROM drivers;

-- 7. Lister les chauffeurs visibles par organisation
SELECT 
  organization_id,
  COUNT(*) as nombre_chauffeurs
FROM drivers
GROUP BY organization_id
ORDER BY nombre_chauffeurs DESC;
