-- ============================================================================
-- CORRECTION : Erreur "column reference user_id is ambiguous"
-- ============================================================================
-- Ce script corrige les politiques RLS qui causent l'ambiguïté
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION DES POLITIQUES RLS AMBIGUËS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins and creators can insert organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can delete organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;

DO $$ BEGIN
  RAISE NOTICE '✅ Anciennes politiques supprimées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- POLITIQUES RLS - user_profiles
-- ============================================================================

-- Les utilisateurs peuvent voir les profils des membres des mêmes organisations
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

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Users can view organization members profiles';
END $$;

-- ============================================================================
-- POLITIQUES RLS - organizations
-- ============================================================================

-- Les utilisateurs peuvent voir les organisations dont ils sont membres
CREATE POLICY "Users can view their organizations"
  ON organizations FOR SELECT
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid()
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Users can view their organizations';
END $$;

-- Les utilisateurs authentifiés peuvent créer des organisations
CREATE POLICY "Authenticated users can create organizations"
  ON organizations FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Authenticated users can create organizations';
END $$;

-- Les admins et créateurs peuvent modifier leurs organisations
CREATE POLICY "Admins can update organizations"
  ON organizations FOR UPDATE
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() 
      AND om.role IN ('admin', 'creator')
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Admins can update organizations';
END $$;

-- Les admins et créateurs peuvent supprimer leurs organisations (soft delete)
CREATE POLICY "Admins can delete organizations"
  ON organizations FOR UPDATE
  USING (
    id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() 
      AND om.role IN ('admin', 'creator')
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Admins can delete organizations';
END $$;

-- ============================================================================
-- POLITIQUES RLS - organization_members
-- ============================================================================

-- Les utilisateurs peuvent voir les membres des organisations dont ils font partie
CREATE POLICY "Users can view organization members"
  ON organization_members FOR SELECT
  USING (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid()
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Users can view organization members';
END $$;

-- Les admins et créateurs peuvent ajouter des membres
CREATE POLICY "Admins and creators can insert organization members"
  ON organization_members FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() 
      AND om.role IN ('admin', 'creator')
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Admins and creators can insert organization members';
END $$;

-- Les admins peuvent modifier les membres
CREATE POLICY "Admins can update organization members"
  ON organization_members FOR UPDATE
  USING (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() 
      AND om.role IN ('admin', 'creator')
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Admins can update organization members';
END $$;

-- Les admins peuvent supprimer des membres
CREATE POLICY "Admins can delete organization members"
  ON organization_members FOR DELETE
  USING (
    organization_id IN (
      SELECT om.organization_id 
      FROM organization_members om
      WHERE om.user_id = auth.uid() 
      AND om.role IN ('admin', 'creator')
    )
  );

DO $$ BEGIN
  RAISE NOTICE '✅ Politique créée : Admins can delete organization members';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DES POLITIQUES';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Compter les politiques pour user_profiles
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'user_profiles';
  
  RAISE NOTICE '📋 user_profiles : % politique(s)', policy_count;
  
  -- Compter les politiques pour organizations
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'organizations';
  
  RAISE NOTICE '📋 organizations : % politique(s)', policy_count;
  
  -- Compter les politiques pour organization_members
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'organization_members';
  
  RAISE NOTICE '📋 organization_members : % politique(s)', policy_count;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ POLITIQUES RLS CORRIGÉES !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINE ÉTAPE :';
  RAISE NOTICE '   Exécutez /create-test-organization.sql';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
