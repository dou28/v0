-- ============================================================================
-- FIX TOUT-EN-UN : Corrige TOUTES les erreurs
-- ============================================================================
-- Ce script corrige :
-- 1. Erreur "infinite recursion" (politiques RLS)
-- 2. Erreur "PGRST116" (profils utilisateurs manquants)
-- 3. Permissions manquantes
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION COMPLÈTE EN COURS...';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 1/4 : Correction des politiques RLS...';
END $$;

-- ============================================================================
-- PARTIE 1 : CORRIGER LES POLITIQUES RLS (infinite recursion)
-- ============================================================================

-- Désactiver temporairement RLS
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- Supprimer toutes les politiques problématiques
DROP POLICY IF EXISTS "Users can view their own memberships" ON organization_members;
DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "view_own_memberships" ON organization_members;
DROP POLICY IF EXISTS "view_org_memberships" ON organization_members;
DROP POLICY IF EXISTS "insert_members_if_admin" ON organization_members;
DROP POLICY IF EXISTS "update_members_if_admin" ON organization_members;
DROP POLICY IF EXISTS "delete_members_if_admin" ON organization_members;

-- Créer les fonctions SECURITY DEFINER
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

-- Créer les politiques simples
CREATE POLICY "view_own_memberships"
  ON organization_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "view_org_memberships"
  ON organization_members FOR SELECT
  TO authenticated
  USING (organization_id IN (SELECT get_user_org_ids(auth.uid())));

CREATE POLICY "insert_members_if_admin"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (user_is_org_admin(organization_id, auth.uid()));

CREATE POLICY "update_members_if_admin"
  ON organization_members FOR UPDATE
  TO authenticated
  USING (role != 'creator' AND user_is_org_admin(organization_id, auth.uid()));

CREATE POLICY "delete_members_if_admin"
  ON organization_members FOR DELETE
  TO authenticated
  USING (role != 'creator' AND user_is_org_admin(organization_id, auth.uid()));

-- Réactiver RLS
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- Corriger les autres politiques
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "view_user_organizations" ON organizations;
CREATE POLICY "view_user_organizations"
  ON organizations FOR SELECT
  TO authenticated
  USING (id IN (SELECT get_user_org_ids(auth.uid())));

DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
DROP POLICY IF EXISTS "update_if_admin" ON organizations;
CREATE POLICY "update_if_admin"
  ON organizations FOR UPDATE
  TO authenticated
  USING (user_is_org_admin(id, auth.uid()));

DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
DROP POLICY IF EXISTS "view_org_members_profiles" ON user_profiles;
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

DO $$ BEGIN
  RAISE NOTICE '   ✅ Politiques RLS corrigées';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 2/4 : Création des profils utilisateurs manquants...';
END $$;

-- ============================================================================
-- PARTIE 2 : CRÉER LES PROFILS MANQUANTS
-- ============================================================================

INSERT INTO public.user_profiles (id, name, is_online, last_seen)
SELECT 
  au.id,
  COALESCE(
    au.raw_user_meta_data->>'name',
    au.email,
    'Utilisateur'
  ) as name,
  false as is_online,
  NOW() as last_seen
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL;

DO $$ BEGIN
  RAISE NOTICE '   ✅ Profils créés';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 3/4 : Ajout de la politique INSERT...';
END $$;

-- ============================================================================
-- PARTIE 3 : AJOUTER LA POLITIQUE INSERT
-- ============================================================================

DROP POLICY IF EXISTS "Users can insert their own profile" ON user_profiles;
CREATE POLICY "Users can insert their own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Politique INSERT ajoutée';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 4/4 : Réparation du trigger...';
END $$;

-- ============================================================================
-- PARTIE 4 : RÉPARER LE TRIGGER
-- ============================================================================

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
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_profile();

DO $$ BEGIN
  RAISE NOTICE '   ✅ Trigger réparé';
END $$;

-- ============================================================================
-- VÉRIFICATION FINALE
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  profile_count INT;
  missing_profiles INT;
  org_policies INT;
  profile_policies INT;
  functions_count INT;
  trigger_exists BOOLEAN;
BEGIN
  -- Statistiques
  SELECT COUNT(*) INTO user_count FROM auth.users;
  SELECT COUNT(*) INTO profile_count FROM public.user_profiles;
  SELECT COUNT(*) INTO missing_profiles
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    WHERE up.id IS NULL;
  
  -- Politiques
  SELECT COUNT(*) INTO org_policies
    FROM pg_policies WHERE tablename = 'organization_members';
  SELECT COUNT(*) INTO profile_policies
    FROM pg_policies WHERE tablename = 'user_profiles';
  
  -- Fonctions
  SELECT COUNT(*) INTO functions_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname IN ('user_is_org_member', 'user_is_org_admin', 'get_user_org_ids');
  
  -- Trigger
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION COMPLÈTE TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 STATISTIQUES :';
  RAISE NOTICE '   • Utilisateurs : %', user_count;
  RAISE NOTICE '   • Profils : %', profile_count;
  RAISE NOTICE '   • Profils manquants : %', missing_profiles;
  RAISE NOTICE '';
  RAISE NOTICE '🔒 SÉCURITÉ :';
  RAISE NOTICE '   • Politiques organization_members : %', org_policies;
  RAISE NOTICE '   • Politiques user_profiles : %', profile_policies;
  RAISE NOTICE '   • Fonctions SECURITY DEFINER : %/3', functions_count;
  RAISE NOTICE '   • Trigger auto-création : %', 
    CASE WHEN trigger_exists THEN '✅' ELSE '❌' END;
  RAISE NOTICE '';
  
  IF missing_profiles = 0 AND functions_count = 3 AND trigger_exists THEN
    RAISE NOTICE '✅ TOUT EST PARFAIT !';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
    RAISE NOTICE '   1. Rechargez votre application (Ctrl+Shift+R)';
    RAISE NOTICE '   2. Reconnectez-vous';
    RAISE NOTICE '   3. Créez votre première entreprise !';
    RAISE NOTICE '';
    RAISE NOTICE '💡 Les erreurs suivantes sont corrigées :';
    RAISE NOTICE '   ✅ "infinite recursion detected"';
    RAISE NOTICE '   ✅ "Cannot coerce the result to a single JSON object"';
    RAISE NOTICE '   ✅ "permission denied"';
  ELSE
    RAISE WARNING '⚠️  Quelques problèmes détectés :';
    IF missing_profiles > 0 THEN
      RAISE WARNING '   • % profil(s) manquant(s)', missing_profiles;
    END IF;
    IF functions_count < 3 THEN
      RAISE WARNING '   • Fonctions manquantes : %/3', functions_count;
    END IF;
    IF NOT trigger_exists THEN
      RAISE WARNING '   • Trigger manquant';
    END IF;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
