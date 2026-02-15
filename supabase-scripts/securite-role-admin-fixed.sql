-- =====================================================
-- PROTECTION RÔLE ADMINISTRATEUR - SUPABASE RLS (CORRIGÉ)
-- Date: 10 Janvier 2026
-- =====================================================

-- ATTENTION : user_profiles utilise "id" et non "user_id"

-- =====================================================
-- 1. ACTIVER RLS SUR LES TABLES
-- =====================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 2. NETTOYAGE DES ANCIENNES POLICIES (si elles existent)
-- =====================================================

DROP POLICY IF EXISTS "Anyone can read user profiles" ON user_profiles;
DROP POLICY IF EXISTS "Only admins can update user roles" ON user_profiles;
DROP POLICY IF EXISTS "Users cannot change their own role" ON user_profiles;
DROP POLICY IF EXISTS "Admins can create users" ON user_profiles;
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Only org admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Only admins can add organization members" ON organization_members;
DROP POLICY IF EXISTS "Only admins can remove organization members" ON organization_members;

-- =====================================================
-- 3. POLICIES POUR user_profiles (CORRIGÉES)
-- =====================================================

-- Policy : Tout le monde peut lire les profils
CREATE POLICY "Anyone can read user profiles"
ON user_profiles
FOR SELECT
USING (true);

-- Policy : Seuls les admins peuvent mettre à jour les rôles
CREATE POLICY "Only admins can update user roles"
ON user_profiles
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
);

-- Policy : Un utilisateur ne peut pas modifier son propre rôle
CREATE POLICY "Users cannot change their own role"
ON user_profiles
FOR UPDATE
USING (
  id != auth.uid()
);

-- Policy : Les admins peuvent créer des utilisateurs
CREATE POLICY "Admins can create users"
ON user_profiles
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
);

-- =====================================================
-- 4. POLICIES POUR organization_members (CORRIGÉES)
-- =====================================================

-- Policy : Les membres peuvent voir les autres membres de leur organisation
CREATE POLICY "Members can view organization members"
ON organization_members
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
  )
);

-- Policy : Seuls les admins d'une org peuvent mettre à jour les rôles
CREATE POLICY "Only org admins can update member roles"
ON organization_members
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
);

-- Policy : Seuls les admins peuvent ajouter des membres
CREATE POLICY "Only admins can add organization members"
ON organization_members
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
);

-- Policy : Seuls les admins peuvent supprimer des membres
CREATE POLICY "Only admins can remove organization members"
ON organization_members
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
  AND user_id != auth.uid()
);

-- =====================================================
-- 5. VÉRIFICATION FINALE
-- =====================================================

-- Vérifier que les policies sont actives
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename IN ('user_profiles', 'organization_members')
ORDER BY tablename, policyname;
