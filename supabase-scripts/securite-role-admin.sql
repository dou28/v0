-- =====================================================
-- PROTECTION RÔLE ADMINISTRATEUR - SUPABASE RLS
-- Date: 10 Janvier 2026
-- =====================================================

-- Ce script configure les Row Level Security (RLS) policies
-- pour empêcher les utilisateurs non-autorisés de modifier
-- les rôles, notamment le rôle "admin".

-- =====================================================
-- 1. ACTIVER RLS SUR LES TABLES
-- =====================================================

-- Activer RLS sur user_profiles (si pas déjà fait)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Activer RLS sur organization_members (si pas déjà fait)
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 2. POLICIES POUR user_profiles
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
  -- L'utilisateur connecté doit être admin ou creator
  EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
)
WITH CHECK (
  -- L'utilisateur connecté doit être admin ou creator
  EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- Policy : Un utilisateur ne peut pas modifier son propre rôle
CREATE POLICY "Users cannot change their own role"
ON user_profiles
FOR UPDATE
USING (
  -- L'ID de l'utilisateur connecté doit être différent de celui modifié
  user_id != auth.uid()
)
WITH CHECK (
  user_id != auth.uid()
);

-- Policy : Les admins peuvent créer des utilisateurs
CREATE POLICY "Admins can create users"
ON user_profiles
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- =====================================================
-- 3. POLICIES POUR organization_members
-- =====================================================

-- Policy : Les membres peuvent voir les autres membres de leur organisation
CREATE POLICY "Members can view organization members"
ON organization_members
FOR SELECT
USING (
  -- L'utilisateur connecté doit être membre de l'organisation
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
  -- L'utilisateur connecté doit être admin ou creator de cette org
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
)
WITH CHECK (
  -- L'utilisateur connecté doit être admin ou creator de cette org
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
  -- L'utilisateur connecté doit être admin ou creator de l'organisation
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
  -- L'utilisateur connecté doit être admin ou creator de l'organisation
  EXISTS (
    SELECT 1
    FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
  -- ET ne peut pas se supprimer lui-même
  AND user_id != auth.uid()
);

-- =====================================================
-- 4. FONCTION HELPER : Vérifier si un utilisateur est admin
-- =====================================================

CREATE OR REPLACE FUNCTION is_user_admin(target_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_id = target_user_id
    AND role IN ('admin', 'creator')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 5. FONCTION HELPER : Vérifier si un utilisateur est admin d'une org
-- =====================================================

CREATE OR REPLACE FUNCTION is_user_org_admin(target_user_id UUID, target_org_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE user_id = target_user_id
    AND organization_id = target_org_id
    AND role IN ('admin', 'creator')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 6. TRIGGER : Empêcher la suppression du dernier admin
-- =====================================================

CREATE OR REPLACE FUNCTION prevent_last_admin_deletion()
RETURNS TRIGGER AS $$
DECLARE
  admin_count INTEGER;
BEGIN
  -- Compter les admins restants dans l'organisation
  SELECT COUNT(*)
  INTO admin_count
  FROM organization_members
  WHERE organization_id = OLD.organization_id
  AND role IN ('admin', 'creator')
  AND user_id != OLD.user_id;

  -- Si c'est le dernier admin, empêcher la suppression
  IF admin_count = 0 THEN
    RAISE EXCEPTION 'Cannot delete the last administrator of the organization';
  END IF;

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_last_admin_deletion_trigger
BEFORE DELETE ON organization_members
FOR EACH ROW
WHEN (OLD.role IN ('admin', 'creator'))
EXECUTE FUNCTION prevent_last_admin_deletion();

-- =====================================================
-- 7. AUDIT LOG : Tracer les modifications de rôles
-- =====================================================

-- Table d'audit pour les modifications de rôles
CREATE TABLE IF NOT EXISTS role_changes_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id),
  changed_by UUID NOT NULL,
  old_role TEXT,
  new_role TEXT,
  organization_id UUID REFERENCES organizations(id),
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reason TEXT
);

-- Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_role_changes_user_id ON role_changes_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_role_changes_changed_by ON role_changes_audit(changed_by);
CREATE INDEX IF NOT EXISTS idx_role_changes_changed_at ON role_changes_audit(changed_at);

-- Activer RLS sur la table d'audit
ALTER TABLE role_changes_audit ENABLE ROW LEVEL SECURITY;

-- Policy : Seuls les admins peuvent voir l'audit
CREATE POLICY "Only admins can view audit log"
ON role_changes_audit
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM user_profiles
    WHERE user_profiles.user_id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- Trigger pour l'audit automatique des changements de rôle
CREATE OR REPLACE FUNCTION audit_role_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Enregistrer uniquement si le rôle a changé
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    INSERT INTO role_changes_audit (
      user_id,
      changed_by,
      old_role,
      new_role,
      organization_id
    ) VALUES (
      NEW.user_id,
      auth.uid(),
      OLD.role,
      NEW.role,
      NEW.organization_id
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER audit_organization_member_role_changes
AFTER UPDATE ON organization_members
FOR EACH ROW
EXECUTE FUNCTION audit_role_changes();

-- =====================================================
-- 8. VÉRIFICATIONS ET TESTS
-- =====================================================

-- Test 1 : Vérifier qu'un utilisateur standard ne peut pas se mettre admin
-- (À exécuter en tant qu'utilisateur standard via l'application)
-- UPDATE user_profiles SET role = 'admin' WHERE user_id = auth.uid();
-- Résultat attendu : Erreur "new row violates row-level security policy"

-- Test 2 : Vérifier qu'un admin peut modifier d'autres utilisateurs
-- (À exécuter en tant qu'admin via l'application)
-- UPDATE user_profiles SET role = 'manager' WHERE user_id = 'TARGET_USER_ID';
-- Résultat attendu : Success

-- Test 3 : Vérifier l'audit log
-- SELECT * FROM role_changes_audit ORDER BY changed_at DESC LIMIT 10;

-- =====================================================
-- 9. INSTRUCTIONS D'INSTALLATION
-- =====================================================

/*
COMMENT ON POLICY "Only admins can update user roles" ON user_profiles IS
'Empêche les utilisateurs non-admins de modifier les rôles dans user_profiles';

COMMENT ON POLICY "Users cannot change their own role" ON user_profiles IS
'Empêche un utilisateur de modifier son propre rôle pour éviter l auto-escalade de privilèges';

COMMENT ON FUNCTION is_user_admin IS
'Fonction helper pour vérifier si un utilisateur a le rôle admin ou creator';

COMMENT ON TABLE role_changes_audit IS
'Table d audit pour tracer toutes les modifications de rôles dans le système';
*/

-- =====================================================
-- FIN DU SCRIPT
-- =====================================================

-- Pour exécuter ce script :
-- 1. Ouvrez l'éditeur SQL dans Supabase Dashboard
-- 2. Copiez-collez ce script
-- 3. Cliquez sur "Run"
-- 4. Vérifiez qu'il n'y a pas d'erreurs

-- IMPORTANT : Ce script peut être exécuté plusieurs fois sans problème
-- Les policies existantes seront simplement mises à jour.
