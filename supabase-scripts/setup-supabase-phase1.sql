-- ============================================================================
-- SETUP SUPABASE - PHASE 1 : Authentification & Organisations
-- ============================================================================
-- Ce script configure les tables de base pour l'authentification et 
-- la gestion des organisations avec système de rôles.
-- ============================================================================

-- Activer l'extension UUID (si pas déjà activée)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE 1: user_profiles
-- Profils utilisateurs étendus (complète auth.users de Supabase)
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

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_user_profiles_online ON user_profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_user_profiles_last_seen ON user_profiles(last_seen DESC);

COMMENT ON TABLE user_profiles IS 'Profils utilisateurs étendus avec informations supplémentaires';

-- ============================================================================
-- TABLE 2: organizations
-- Entreprises avec différents types (flotte, mécanique, etc.)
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

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_organizations_type ON organizations(type);
CREATE INDEX IF NOT EXISTS idx_organizations_created_by ON organizations(created_by);
CREATE INDEX IF NOT EXISTS idx_organizations_deleted ON organizations(is_deleted) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_organizations_name ON organizations(name);

COMMENT ON TABLE organizations IS 'Entreprises gérées dans le système';
COMMENT ON COLUMN organizations.type IS 'Type d''entreprise: fleet, multi-management, mechanic, budget, taxi-fleet, entreprise';

-- ============================================================================
-- TABLE 3: organization_members
-- Gestion des membres et rôles dans les organisations
-- ============================================================================

CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('creator', 'admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Un utilisateur ne peut avoir qu'un seul rôle par organisation
  UNIQUE(organization_id, user_id)
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_org_members_org ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON organization_members(role);

COMMENT ON TABLE organization_members IS 'Membres des organisations avec leurs rôles';
COMMENT ON COLUMN organization_members.role IS 'Rôle: creator (créateur), admin (administrateur), member (membre)';

-- ============================================================================
-- TABLE 4: activity_history
-- Historique global de toutes les actions (Phase 1: users & organizations)
-- ============================================================================

CREATE TABLE IF NOT EXISTS activity_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Action
  action TEXT CHECK (action IN ('add', 'edit', 'delete')) NOT NULL,
  target_type TEXT CHECK (target_type IN ('user', 'organization', 'vehicle', 'driver', 'client', 'invoice', 'document', 'work_order')) NOT NULL,
  target_id UUID,
  target_name TEXT NOT NULL,
  
  -- Détails
  details TEXT NOT NULL,
  previous_data JSONB, -- Données avant modification
  new_data JSONB, -- Nouvelles données
  
  -- Métadonnées
  performed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  performed_by_name TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- IP et user agent pour l'audit (optionnel)
  ip_address INET,
  user_agent TEXT
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_activity_org ON activity_history(organization_id);
CREATE INDEX IF NOT EXISTS idx_activity_type ON activity_history(target_type);
CREATE INDEX IF NOT EXISTS idx_activity_timestamp ON activity_history(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_history(performed_by);
CREATE INDEX IF NOT EXISTS idx_activity_action ON activity_history(action);

COMMENT ON TABLE activity_history IS 'Historique global de toutes les modifications';

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger 1: Créer automatiquement le profil utilisateur après inscription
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

COMMENT ON FUNCTION create_user_profile() IS 'Crée automatiquement un profil utilisateur après inscription';

-- Trigger 2: Ajouter automatiquement le créateur comme membre de l'organisation
CREATE OR REPLACE FUNCTION create_organization_creator()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Ajouter l'utilisateur créateur comme membre avec le rôle 'creator'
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

COMMENT ON FUNCTION create_organization_creator() IS 'Ajoute automatiquement le créateur comme membre de l''organisation';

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

COMMENT ON FUNCTION update_updated_at() IS 'Met à jour automatiquement le champ updated_at';

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Activer RLS sur toutes les tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_history ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- POLITIQUES RLS - user_profiles
-- ============================================================================

-- Les utilisateurs peuvent voir leur propre profil
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
CREATE POLICY "Users can view their own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

-- Les utilisateurs peuvent voir les profils des membres de leurs organisations
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
CREATE POLICY "Users can view organization members profiles"
  ON user_profiles FOR SELECT
  USING (
    id IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id IN (
        SELECT om2.organization_id 
        FROM organization_members om2
        WHERE om2.user_id = auth.uid()
      )
    )
  );

-- Les utilisateurs peuvent modifier leur propre profil
DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;
CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================================================
-- POLITIQUES RLS - organizations
-- ============================================================================

-- Les utilisateurs peuvent voir les organisations dont ils sont membres
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
CREATE POLICY "Users can view their organizations"
  ON organizations FOR SELECT
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid()
    )
  );

-- Les utilisateurs authentifiés peuvent créer des organisations
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

-- Les créateurs et admins peuvent modifier leurs organisations
DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
CREATE POLICY "Admins can update their organizations"
  ON organizations FOR UPDATE
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() AND om.role IN ('creator', 'admin')
    )
  );

-- Les créateurs peuvent "supprimer" leurs organisations (soft delete)
DROP POLICY IF EXISTS "Creators can delete their organizations" ON organizations;
CREATE POLICY "Creators can delete their organizations"
  ON organizations FOR UPDATE
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() AND om.role = 'creator'
    )
  );

-- ============================================================================
-- POLITIQUES RLS - organization_members
-- ============================================================================

-- Les membres peuvent voir les autres membres de leur organisation (SANS RÉCURSION)
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
CREATE POLICY "Members can view organization members"
  ON organization_members FOR SELECT
  USING (
    -- L'utilisateur lui-même
    user_id = auth.uid()
    OR
    -- Membres de la même organisation (utilise la fonction SECURITY DEFINER)
    organization_id IN (SELECT user_organizations(auth.uid()))
  );

-- Les admins peuvent ajouter des membres (utilise la fonction helper)
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
CREATE POLICY "Admins can add members"
  ON organization_members FOR INSERT
  WITH CHECK (user_is_admin(organization_id, auth.uid()));

-- Les admins peuvent modifier les rôles (sauf le créateur)
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
CREATE POLICY "Admins can update member roles"
  ON organization_members FOR UPDATE
  USING (
    user_is_admin(organization_id, auth.uid())
    AND role != 'creator'
  );

-- Les admins peuvent supprimer des membres (sauf le créateur)
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
CREATE POLICY "Admins can delete members"
  ON organization_members FOR DELETE
  USING (
    user_is_admin(organization_id, auth.uid())
    AND role != 'creator'
  );

-- ============================================================================
-- POLITIQUES RLS - activity_history
-- ============================================================================

-- Seuls les admins et créateurs peuvent voir l'historique
DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
CREATE POLICY "Admins can view activity history"
  ON activity_history FOR SELECT
  USING (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() AND om.role IN ('creator', 'admin')
    )
    OR organization_id IS NULL -- Historique global pour les super admins
  );

-- Tous les membres peuvent ajouter à l'historique
DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
CREATE POLICY "Members can add activity history"
  ON activity_history FOR INSERT
  WITH CHECK (
    performed_by = auth.uid()
    AND (
      organization_id IN (
        SELECT om.organization_id 
        FROM organization_members om
        WHERE om.user_id = auth.uid()
      )
      OR organization_id IS NULL
    )
  );

-- Seuls les créateurs peuvent supprimer l'historique
DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;
CREATE POLICY "Creators can delete activity history"
  ON activity_history FOR DELETE
  USING (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() AND om.role = 'creator'
    )
  );

-- ============================================================================
-- FONCTIONS UTILITAIRES
-- ============================================================================

-- Fonction pour obtenir les organisations d'un utilisateur (SECURITY DEFINER - contourne RLS)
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

COMMENT ON FUNCTION user_organizations IS 'Retourne les IDs des organisations d''un utilisateur (contourne RLS)';

-- Fonction pour vérifier si un utilisateur est admin/creator (SECURITY DEFINER)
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

COMMENT ON FUNCTION user_is_admin IS 'Vérifie si un utilisateur est admin ou créateur';

-- Fonction pour vérifier si un utilisateur est créateur (SECURITY DEFINER)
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

COMMENT ON FUNCTION user_is_creator IS 'Vérifie si un utilisateur est créateur d''une organisation';

-- Fonction pour obtenir le rôle d'un utilisateur dans une organisation
CREATE OR REPLACE FUNCTION get_user_role(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS TEXT AS $$
  SELECT role 
  FROM organization_members
  WHERE organization_id = p_organization_id AND user_id = p_user_id;
$$ LANGUAGE SQL SECURITY DEFINER;

COMMENT ON FUNCTION get_user_role IS 'Retourne le rôle d''un utilisateur dans une organisation';

-- Fonction pour vérifier si un utilisateur est admin ou créateur (ancienne version - gardée pour compatibilité)
CREATE OR REPLACE FUNCTION is_org_admin(p_organization_id UUID, p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
  SELECT user_is_admin(p_organization_id, p_user_id);
$$ LANGUAGE SQL SECURITY DEFINER;

COMMENT ON FUNCTION is_org_admin IS 'Vérifie si un utilisateur est admin ou créateur d''une organisation (alias de user_is_admin)';

-- ============================================================================
-- DONNÉES DE TEST (Optionnel - Décommenter si souhaité)
-- ============================================================================

-- INSERT INTO organizations (name, type, created_by) VALUES
-- ('Transport Express', 'fleet', auth.uid()),
-- ('Garage Martin', 'mechanic', auth.uid()),
-- ('Taxi City', 'taxi-fleet', auth.uid());

-- ============================================================================
-- FIN DU SCRIPT PHASE 1
-- ============================================================================

-- Vérification finale
DO $$
BEGIN
  RAISE NOTICE '✅ Phase 1 installée avec succès !';
  RAISE NOTICE '📊 Tables créées: user_profiles, organizations, organization_members, activity_history';
  RAISE NOTICE '🔒 RLS activé avec politiques de sécurité';
  RAISE NOTICE '⚡ Triggers configurés pour automation';
  RAISE NOTICE '🎯 Prêt pour l''intégration frontend !';
END $$;