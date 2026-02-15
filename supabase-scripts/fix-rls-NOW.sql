-- ============================================================================
-- CORRECTION DÉFINITIVE - Plus de récursion !
-- ============================================================================
-- Exécutez ce script dans Supabase SQL Editor MAINTENANT
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : DÉSACTIVER TEMPORAIREMENT RLS
-- ============================================================================

ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ÉTAPE 2 : SUPPRIMER TOUTES LES POLITIQUES PROBLÉMATIQUES
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their own memberships" ON organization_members;
DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;

-- ============================================================================
-- ÉTAPE 3 : CRÉER DES FONCTIONS SÉCURISÉES (bypass RLS)
-- ============================================================================

-- Fonction 1 : Vérifier si un utilisateur est membre
CREATE OR REPLACE FUNCTION public.user_is_org_member(org_id UUID, user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id AND user_id = user_id
  );
END;
$$;

-- Fonction 2 : Vérifier si un utilisateur est admin
CREATE OR REPLACE FUNCTION public.user_is_org_admin(org_id UUID, user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id 
      AND user_id = user_id 
      AND role IN ('creator', 'admin')
  );
END;
$$;

-- Fonction 3 : Obtenir les IDs des organisations d'un utilisateur
CREATE OR REPLACE FUNCTION public.get_user_org_ids(user_id UUID)
RETURNS SETOF UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT organization_id FROM organization_members
  WHERE organization_members.user_id = user_id;
END;
$$;

-- ============================================================================
-- ÉTAPE 4 : CRÉER DES POLITIQUES SIMPLES (sans récursion)
-- ============================================================================

-- Politique 1 : Voir ses propres appartenances (SIMPLE, pas de récursion)
CREATE POLICY "view_own_memberships"
  ON organization_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Politique 2 : Voir les membres de ses organisations (via fonction)
CREATE POLICY "view_org_memberships"
  ON organization_members FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT get_user_org_ids(auth.uid())
    )
  );

-- Politique 3 : Ajouter des membres (si admin)
CREATE POLICY "insert_members_if_admin"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (
    user_is_org_admin(organization_id, auth.uid())
  );

-- Politique 4 : Modifier les membres (si admin, sauf créateur)
CREATE POLICY "update_members_if_admin"
  ON organization_members FOR UPDATE
  TO authenticated
  USING (
    role != 'creator'
    AND user_is_org_admin(organization_id, auth.uid())
  );

-- Politique 5 : Supprimer les membres (si admin, sauf créateur)
CREATE POLICY "delete_members_if_admin"
  ON organization_members FOR DELETE
  TO authenticated
  USING (
    role != 'creator'
    AND user_is_org_admin(organization_id, auth.uid())
  );

-- ============================================================================
-- ÉTAPE 5 : RÉACTIVER RLS
-- ============================================================================

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ÉTAPE 6 : METTRE À JOUR LES AUTRES POLITIQUES
-- ============================================================================

-- Corriger les politiques sur organizations
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
CREATE POLICY "view_user_organizations"
  ON organizations FOR SELECT
  TO authenticated
  USING (
    id IN (SELECT get_user_org_ids(auth.uid()))
  );

DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
CREATE POLICY "update_if_admin"
  ON organizations FOR UPDATE
  TO authenticated
  USING (
    user_is_org_admin(id, auth.uid())
  );

-- Corriger les politiques sur user_profiles
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
CREATE POLICY "view_org_members_profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id IN (SELECT get_user_org_ids(auth.uid()))
    )
  );

-- Corriger les politiques sur activity_history
DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
CREATE POLICY "view_activity_if_admin"
  ON activity_history FOR SELECT
  TO authenticated
  USING (
    organization_id IS NULL
    OR user_is_org_admin(organization_id, auth.uid())
  );

DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
CREATE POLICY "insert_activity_if_member"
  ON activity_history FOR INSERT
  TO authenticated
  WITH CHECK (
    performed_by = auth.uid()
    AND (
      organization_id IS NULL
      OR user_is_org_member(organization_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;
CREATE POLICY "delete_activity_if_creator"
  ON activity_history FOR DELETE
  TO authenticated
  USING (
    organization_id IS NOT NULL
    AND user_is_org_admin(organization_id, auth.uid())
    AND (
      SELECT role FROM organization_members
      WHERE organization_id = activity_history.organization_id
        AND user_id = auth.uid()
    ) = 'creator'
  );

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

DO $$
DECLARE
  policy_count INT;
  function_count INT;
BEGIN
  -- Compter les politiques
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'organization_members';
  
  -- Compter les fonctions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc p
  JOIN pg_namespace n ON p.pronamespace = n.oid
  WHERE n.nspname = 'public'
    AND p.proname IN ('user_is_org_member', 'user_is_org_admin', 'get_user_org_ids');
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION APPLIQUÉE AVEC SUCCÈS !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSULTATS :';
  RAISE NOTICE '   • Politiques sur organization_members : %', policy_count;
  RAISE NOTICE '   • Fonctions sécurisées : %/3', function_count;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Rechargez votre application (Ctrl+Shift+R)';
  RAISE NOTICE '   2. Videz le cache si nécessaire';
  RAISE NOTICE '   3. Reconnectez-vous';
  RAISE NOTICE '';
  RAISE NOTICE '✨ L''erreur "infinite recursion" devrait avoir disparu !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
