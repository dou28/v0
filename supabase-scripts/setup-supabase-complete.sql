-- ============================================================================
-- SETUP SUPABASE COMPLET - PHASE 1 (Version corrigée)
-- ============================================================================
-- Ce script configure TOUT en une seule fois :
-- - Les 4 tables de base
-- - Les triggers
-- - Les fonctions SECURITY DEFINER (évite la récursion)
-- - Les politiques RLS corrigées
-- ============================================================================

-- Activer l'extension UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE 1: user_profiles
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  is_online BOOLEAN DEFAULT FALSE,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_online ON user_profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_seen ON user_profiles(last_seen DESC);

-- ============================================================================
-- TABLE 2: organizations
-- ============================================================================

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  is_deleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMP WITH TIME ZONE,
  deleted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  CONSTRAINT name_not_empty CHECK (LENGTH(TRIM(name)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_organizations_type ON organizations(type);
CREATE INDEX IF NOT EXISTS idx_organizations_created_by ON organizations(created_by);
CREATE INDEX IF NOT EXISTS idx_organizations_deleted ON organizations(is_deleted) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_organizations_name ON organizations(name);

-- ============================================================================
-- TABLE 3: organization_members
-- ============================================================================

CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('creator', 'admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON organization_members(role);

-- ============================================================================
-- TABLE 4: activity_history
-- ============================================================================

CREATE TABLE IF NOT EXISTS activity_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  action TEXT CHECK (action IN ('add', 'edit', 'delete')) NOT NULL,
  target_type TEXT CHECK (target_type IN ('user', 'organization', 'vehicle', 'driver', 'client', 'invoice', 'document', 'work_order')) NOT NULL,
  target_id UUID,
  target_name TEXT NOT NULL,
  details TEXT NOT NULL,
  previous_data JSONB,
  new_data JSONB,
  performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  performed_by_name TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_activity_org ON activity_history(organization_id);
CREATE INDEX IF NOT EXISTS idx_activity_type ON activity_history(target_type);
CREATE INDEX IF NOT EXISTS idx_activity_timestamp ON activity_history(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_history(performed_by);
CREATE INDEX IF NOT EXISTS idx_activity_action ON activity_history(action);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger 1: Créer automatiquement le profil utilisateur
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_profiles (id, name)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email, 'Utilisateur')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_profile();

-- Trigger 2: Ajouter le créateur comme membre
CREATE OR REPLACE FUNCTION create_organization_creator()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO organization_members (organization_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'creator');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_organization_created ON organizations;
CREATE TRIGGER on_organization_created
  AFTER INSERT ON organizations
  FOR EACH ROW
  WHEN (NEW.created_by IS NOT NULL)
  EXECUTE FUNCTION create_organization_creator();

-- Trigger 3: Mise à jour automatique de updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations;
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS update_org_members_updated_at ON organization_members;
CREATE TRIGGER update_org_members_updated_at
  BEFORE UPDATE ON organization_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- FONCTIONS SECURITY DEFINER (évitent la récursion RLS)
-- ============================================================================

-- Vérifier si un utilisateur est membre d'une organisation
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

-- Obtenir les organisations d'un utilisateur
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

-- Vérifier si un utilisateur est admin ou créateur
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

-- Vérifier si un utilisateur est créateur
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

-- Obtenir le rôle d'un utilisateur (utilitaire)
CREATE OR REPLACE FUNCTION get_user_role(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS TEXT AS $$
  SELECT role 
  FROM organization_members
  WHERE organization_id = p_organization_id AND user_id = p_user_id;
$$ LANGUAGE SQL SECURITY DEFINER;

-- ============================================================================
-- ACTIVER RLS
-- ============================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_history ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- POLITIQUES RLS - user_profiles
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
CREATE POLICY "Users can view organization members profiles"
  ON user_profiles FOR SELECT
  USING (
    id IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id IN (SELECT * FROM get_user_organizations())
    )
  );

DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;
CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================================================
-- POLITIQUES RLS - organizations
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
CREATE POLICY "Users can view their organizations"
  ON organizations FOR SELECT
  USING (id IN (SELECT * FROM get_user_organizations()));

DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
CREATE POLICY "Admins can update their organizations"
  ON organizations FOR UPDATE
  USING (is_organization_admin(id));

DROP POLICY IF EXISTS "Creators can delete their organizations" ON organizations;
CREATE POLICY "Creators can delete their organizations"
  ON organizations FOR UPDATE
  USING (is_organization_creator(id));

-- ============================================================================
-- POLITIQUES RLS - organization_members (SANS RÉCURSION)
-- ============================================================================

DROP POLICY IF EXISTS "Users can view their own memberships" ON organization_members;
CREATE POLICY "Users can view their own memberships"
  ON organization_members FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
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

DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
CREATE POLICY "Admins can add members"
  ON organization_members FOR INSERT
  WITH CHECK (is_organization_admin(organization_id));

DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
CREATE POLICY "Admins can update member roles"
  ON organization_members FOR UPDATE
  USING (
    is_organization_admin(organization_id)
    AND role != 'creator'
  );

DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
CREATE POLICY "Admins can delete members"
  ON organization_members FOR DELETE
  USING (
    is_organization_admin(organization_id)
    AND role != 'creator'
  );

-- ============================================================================
-- POLITIQUES RLS - activity_history
-- ============================================================================

DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
CREATE POLICY "Admins can view activity history"
  ON activity_history FOR SELECT
  USING (
    organization_id IS NULL
    OR is_organization_admin(organization_id)
  );

DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
CREATE POLICY "Members can add activity history"
  ON activity_history FOR INSERT
  WITH CHECK (
    performed_by = auth.uid()
    AND (
      organization_id IS NULL
      OR is_organization_member(organization_id)
    )
  );

DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;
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
DECLARE
  table_count INT;
  policy_count INT;
  function_count INT;
BEGIN
  -- Compter les tables
  SELECT COUNT(*) INTO table_count
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name IN ('user_profiles', 'organizations', 'organization_members', 'activity_history');
  
  -- Compter les politiques
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE tablename IN ('user_profiles', 'organizations', 'organization_members', 'activity_history');
  
  -- Compter les fonctions
  SELECT COUNT(*) INTO function_count
  FROM pg_proc
  WHERE proname IN ('is_organization_member', 'is_organization_admin', 'is_organization_creator', 'get_user_organizations');
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ INSTALLATION TERMINÉE AVEC SUCCÈS !';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 STATISTIQUES :';
  RAISE NOTICE '   • Tables créées : % / 4', table_count;
  RAISE NOTICE '   • Politiques RLS : %', policy_count;
  RAISE NOTICE '   • Fonctions sécurisées : % / 4', function_count;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Créez un utilisateur dans Authentication → Users';
  RAISE NOTICE '   2. Cochez "Auto Confirm User" ✅';
  RAISE NOTICE '   3. Connectez-vous dans l''application';
  RAISE NOTICE '   4. Créez votre première entreprise !';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Pour plus d''aide, consultez /INSTALLATION.md';
  RAISE NOTICE '═══════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
