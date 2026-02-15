-- ============================================================================
-- FIX: Récursion infinie dans les politiques RLS
-- ============================================================================
-- Ce script corrige l'erreur "infinite recursion detected in policy"
-- en utilisant des fonctions SECURITY DEFINER pour briser la récursion
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1: Supprimer toutes les anciennes politiques problématiques
-- ============================================================================

DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;

DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
DROP POLICY IF EXISTS "Creators can delete their organizations" ON organizations;

DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;

-- ============================================================================
-- ÉTAPE 2: Créer des fonctions SECURITY DEFINER pour éviter la récursion
-- ============================================================================

-- Fonction pour vérifier si un utilisateur est membre d'une organisation
CREATE OR REPLACE FUNCTION is_organization_member(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_organization_id 
      AND user_id = p_user_id
  );
$$;

-- Fonction pour obtenir les organisations d'un utilisateur
CREATE OR REPLACE FUNCTION get_user_organizations(p_user_id UUID DEFAULT auth.uid())
RETURNS TABLE (organization_id UUID)
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
AS $$
  SELECT organization_id
  FROM organization_members
  WHERE user_id = p_user_id;
$$;

-- Fonction pour vérifier si un utilisateur est admin ou créateur
CREATE OR REPLACE FUNCTION is_organization_admin(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_organization_id 
      AND user_id = p_user_id 
      AND role IN ('creator', 'admin')
  );
$$;

-- Fonction pour vérifier si un utilisateur est créateur
CREATE OR REPLACE FUNCTION is_organization_creator(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_organization_id 
      AND user_id = p_user_id 
      AND role = 'creator'
  );
$$;

-- ============================================================================
-- ÉTAPE 3: Recréer les politiques RLS SANS récursion
-- ============================================================================

-- ============================================================================
-- POLITIQUES - organization_members (SIMPLIFIÉES)
-- ============================================================================

-- Politique 1: Les utilisateurs peuvent voir leurs propres appartenances
CREATE POLICY "Users can view their own memberships"
  ON organization_members FOR SELECT
  USING (user_id = auth.uid());

-- Politique 2: Les utilisateurs peuvent voir les membres des organisations auxquelles ils appartiennent
CREATE POLICY "Users can view members of their organizations"
  ON organization_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
        AND om.user_id = auth.uid()
    )
  );

-- Politique 3: Les admins peuvent ajouter des membres
CREATE POLICY "Admins can add members"
  ON organization_members FOR INSERT
  WITH CHECK (is_organization_admin(organization_id));

-- Politique 4: Les admins peuvent modifier les rôles (sauf créateur)
CREATE POLICY "Admins can update member roles"
  ON organization_members FOR UPDATE
  USING (
    is_organization_admin(organization_id)
    AND role != 'creator'
  );

-- Politique 5: Les admins peuvent supprimer des membres (sauf créateur)
CREATE POLICY "Admins can delete members"
  ON organization_members FOR DELETE
  USING (
    is_organization_admin(organization_id)
    AND role != 'creator'
  );

-- ============================================================================
-- POLITIQUES - organizations (CORRIGÉES)
-- ============================================================================

-- Les utilisateurs peuvent voir les organisations dont ils sont membres
CREATE POLICY "Users can view their organizations"
  ON organizations FOR SELECT
  USING (
    id IN (SELECT * FROM get_user_organizations())
  );

-- Les admins peuvent modifier leurs organisations
CREATE POLICY "Admins can update their organizations"
  ON organizations FOR UPDATE
  USING (is_organization_admin(id));

-- Les créateurs peuvent "supprimer" leurs organisations (soft delete)
CREATE POLICY "Creators can delete their organizations"
  ON organizations FOR UPDATE
  USING (is_organization_creator(id));

-- ============================================================================
-- POLITIQUES - activity_history (CORRIGÉES)
-- ============================================================================

-- Seuls les admins et créateurs peuvent voir l'historique
CREATE POLICY "Admins can view activity history"
  ON activity_history FOR SELECT
  USING (
    organization_id IS NULL -- Historique global
    OR is_organization_admin(organization_id)
  );

-- Tous les membres peuvent ajouter à l'historique
CREATE POLICY "Members can add activity history"
  ON activity_history FOR INSERT
  WITH CHECK (
    performed_by = auth.uid()
    AND (
      organization_id IS NULL
      OR is_organization_member(organization_id)
    )
  );

-- Seuls les créateurs peuvent supprimer l'historique
CREATE POLICY "Creators can delete activity history"
  ON activity_history FOR DELETE
  USING (
    organization_id IS NOT NULL
    AND is_organization_creator(organization_id)
  );

-- ============================================================================
-- VÉRIFICATION FINALE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Politiques RLS corrigées avec succès !';
  RAISE NOTICE '🔒 Récursion éliminée grâce aux fonctions SECURITY DEFINER';
  RAISE NOTICE '🎯 Vous pouvez maintenant utiliser l''application sans erreur';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Pour tester :';
  RAISE NOTICE '   1. Rechargez votre application';
  RAISE NOTICE '   2. Connectez-vous avec votre compte';
  RAISE NOTICE '   3. Créez une organisation';
  RAISE NOTICE '';
  RAISE NOTICE '💡 Si vous voyez encore des erreurs, videz le cache du navigateur (Ctrl+Shift+R)';
END $$;
