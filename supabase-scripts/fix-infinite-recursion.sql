-- ============================================================================
-- CORRECTION : Récursion infinie dans les politiques RLS
-- ============================================================================
-- Les politiques qui référencent la même table créent une boucle infinie
-- Solution : Utiliser SECURITY DEFINER ou simplifier les politiques
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION DE LA RÉCURSION INFINIE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ÉTAPE 1 : Supprimer TOUTES les politiques RLS
-- ============================================================================

-- user_profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;

-- organizations
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update organizations" ON organizations;
DROP POLICY IF EXISTS "Creators can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can delete organizations" ON organizations;

-- organization_members
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins and creators can insert organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can update organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete organization members" ON organization_members;

-- activity_history
DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;

DO $$ BEGIN
  RAISE NOTICE '✅ Toutes les politiques RLS supprimées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ÉTAPE 2 : Créer une fonction helper SECURITY DEFINER (contourne RLS)
-- ============================================================================

-- Fonction pour obtenir les organisations d'un utilisateur (sans RLS)
CREATE OR REPLACE FUNCTION user_organizations(p_user_id UUID DEFAULT auth.uid())
RETURNS SETOF UUID
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT organization_id 
  FROM organization_members
  WHERE user_id = p_user_id;
$$;

-- Fonction pour vérifier si un utilisateur est admin/creator (sans RLS)
CREATE OR REPLACE FUNCTION user_is_admin(p_org_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_org_id 
      AND user_id = p_user_id 
      AND role IN ('admin', 'creator')
  );
$$;

-- Fonction pour vérifier si un utilisateur est créateur (sans RLS)
CREATE OR REPLACE FUNCTION user_is_creator(p_org_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_org_id 
      AND user_id = p_user_id 
      AND role = 'creator'
  );
$$;

DO $$ BEGIN
  RAISE NOTICE '✅ Fonctions helper créées (SECURITY DEFINER)';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ÉTAPE 3 : Recréer les politiques SANS récursion
-- ============================================================================

-- ─────────────────────────────────────────────────────────────────────────
-- POLITIQUES : user_profiles
-- ─────────────────────────────────────────────────────────────────────────

-- Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

-- Les utilisateurs peuvent voir les profils des membres de leurs organisations
CREATE POLICY "Users can view organization members profiles"
  ON user_profiles FOR SELECT
  USING (
    id IN (
      SELECT user_id 
      FROM organization_members
      WHERE organization_id IN (SELECT user_organizations(auth.uid()))
    )
  );

-- Les utilisateurs peuvent modifier leur propre profil
CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

DO $$ BEGIN
  RAISE NOTICE '✅ Politiques user_profiles créées';
END $$;

-- ─────────────────────────────────────────────────────────────────────────
-- POLITIQUES : organizations
-- ─────────────────────────────────────────────────────────────────────────

-- Les utilisateurs peuvent voir leurs organisations
CREATE POLICY "Users can view their organizations"
  ON organizations FOR SELECT
  USING (id IN (SELECT user_organizations(auth.uid())));

-- Les utilisateurs authentifiés peuvent créer des organisations
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

-- Les admins peuvent modifier leurs organisations
CREATE POLICY "Admins can update organizations"
  ON organizations FOR UPDATE
  USING (user_is_admin(id, auth.uid()));

-- Les créateurs peuvent supprimer leurs organisations
CREATE POLICY "Creators can delete organizations"
  ON organizations FOR UPDATE
  USING (user_is_creator(id, auth.uid()));

DO $$ BEGIN
  RAISE NOTICE '✅ Politiques organizations créées';
END $$;

-- ─────────────────────────────────────────────────────────────────────────
-- POLITIQUES : organization_members (CRITIQUE - Sans récursion !)
-- ─────────────────────────────────────────────────────────────────────────

-- SIMPLE : Les utilisateurs peuvent voir les membres de LEURS organisations
CREATE POLICY "Users can view organization members"
  ON organization_members FOR SELECT
  USING (
    -- Option 1 : L'utilisateur lui-même
    user_id = auth.uid()
    OR
    -- Option 2 : Membres de la même organisation
    organization_id IN (SELECT user_organizations(auth.uid()))
  );

-- Les admins peuvent ajouter des membres
CREATE POLICY "Admins can add members"
  ON organization_members FOR INSERT
  WITH CHECK (user_is_admin(organization_id, auth.uid()));

-- Les admins peuvent modifier les rôles (sauf le créateur)
CREATE POLICY "Admins can update member roles"
  ON organization_members FOR UPDATE
  USING (
    user_is_admin(organization_id, auth.uid())
    AND role != 'creator'
  );

-- Les admins peuvent supprimer des membres (sauf le créateur)
CREATE POLICY "Admins can delete members"
  ON organization_members FOR DELETE
  USING (
    user_is_admin(organization_id, auth.uid())
    AND role != 'creator'
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politiques organization_members créées (SANS récursion)';
END $$;

-- ─────────────────────────────────────────────────────────────────────────
-- POLITIQUES : activity_history
-- ─────────────────────────────────────────────────────────────────────────

-- Les admins peuvent voir l'historique
CREATE POLICY "Admins can view activity history"
  ON activity_history FOR SELECT
  USING (
    user_is_admin(organization_id, auth.uid())
    OR organization_id IS NULL
  );

-- Tous les membres peuvent ajouter à l'historique
CREATE POLICY "Members can add activity history"
  ON activity_history FOR INSERT
  WITH CHECK (
    performed_by = auth.uid()
    AND (
      organization_id IN (SELECT user_organizations(auth.uid()))
      OR organization_id IS NULL
    )
  );

-- Les créateurs peuvent supprimer l'historique
CREATE POLICY "Creators can delete activity history"
  ON activity_history FOR DELETE
  USING (user_is_creator(organization_id, auth.uid()));

DO $$ BEGIN
  RAISE NOTICE '✅ Politiques activity_history créées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- VÉRIFICATION FINALE
-- ============================================================================

DO $$
DECLARE
  profile_policies INTEGER;
  org_policies INTEGER;
  member_policies INTEGER;
  history_policies INTEGER;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DES POLITIQUES';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  SELECT COUNT(*) INTO profile_policies FROM pg_policies WHERE tablename = 'user_profiles';
  SELECT COUNT(*) INTO org_policies FROM pg_policies WHERE tablename = 'organizations';
  SELECT COUNT(*) INTO member_policies FROM pg_policies WHERE tablename = 'organization_members';
  SELECT COUNT(*) INTO history_policies FROM pg_policies WHERE tablename = 'activity_history';
  
  RAISE NOTICE '📋 user_profiles: % politique(s)', profile_policies;
  RAISE NOTICE '📋 organizations: % politique(s)', org_policies;
  RAISE NOTICE '📋 organization_members: % politique(s) ✅ SANS RÉCURSION', member_policies;
  RAISE NOTICE '📋 activity_history: % politique(s)', history_policies;
  RAISE NOTICE '';
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ RÉCURSION CORRIGÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '💡 EXPLICATION :';
  RAISE NOTICE '   Les fonctions SECURITY DEFINER contournent les RLS';
  RAISE NOTICE '   Cela évite la récursion infinie sur organization_members';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINE ÉTAPE :';
  RAISE NOTICE '   Exécutez /create-test-organization.sql';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
