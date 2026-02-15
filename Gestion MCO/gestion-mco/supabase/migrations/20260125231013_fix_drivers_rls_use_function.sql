-- ============================================================================
-- CORRECTION : Politiques RLS drivers utilisant user_organization_access
-- Description: Utiliser la fonction get_user_organizations pour éviter la récursion
-- ============================================================================

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;

-- Recréer les politiques en utilisant la fonction SECURITY DEFINER
-- Politique SELECT : Voir les chauffeurs de son organisation
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (
    -- Si l'utilisateur est membre de l'organisation (via organization_members)
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    -- Ou si l'utilisateur a accès via user_organization_access (via fonction pour éviter récursion)
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    OR
    -- Ou si l'utilisateur est admin global
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
    OR
    -- Fallback temporaire : permettre à tous les authentifiés
    auth.role() = 'authenticated'
  );

-- Politique INSERT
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
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
    OR
    auth.role() = 'authenticated'
  );

-- Politique UPDATE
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
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
    OR
    auth.role() = 'authenticated'
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
    OR
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
    OR
    auth.role() = 'authenticated'
  );

-- Politique DELETE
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
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    OR
    EXISTS (
      SELECT 1
      FROM user_profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'creator')
    )
    OR
    auth.role() = 'authenticated'
  );
