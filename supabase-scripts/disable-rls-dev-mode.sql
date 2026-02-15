-- ============================================================================
-- MODE DÉVELOPPEMENT : Désactiver complètement RLS
-- ============================================================================
-- Solution la plus simple pour le développement
-- À réactiver en production avec des politiques correctes
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔓 MODE DÉVELOPPEMENT - DÉSACTIVATION RLS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- SUPPRIMER TOUTES LES POLITIQUES
-- ============================================================================

-- user_profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Anyone can view profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;

-- organizations
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update organizations" ON organizations;
DROP POLICY IF EXISTS "Creators can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can delete organizations" ON organizations;
DROP POLICY IF EXISTS "Anyone can view organizations" ON organizations;
DROP POLICY IF EXISTS "Anyone can create organizations" ON organizations;
DROP POLICY IF EXISTS "Anyone can update organizations" ON organizations;

-- organization_members
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Admins and creators can insert organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can update organization members" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete members" ON organization_members;
DROP POLICY IF EXISTS "Admins can delete organization members" ON organization_members;
DROP POLICY IF EXISTS "Anyone can view members" ON organization_members;
DROP POLICY IF EXISTS "Anyone can add members" ON organization_members;
DROP POLICY IF EXISTS "Anyone can update members" ON organization_members;
DROP POLICY IF EXISTS "Anyone can delete members" ON organization_members;

-- activity_history
DROP POLICY IF EXISTS "Admins can view activity history" ON activity_history;
DROP POLICY IF EXISTS "Members can add activity history" ON activity_history;
DROP POLICY IF EXISTS "Creators can delete activity history" ON activity_history;
DROP POLICY IF EXISTS "Anyone can view history" ON activity_history;
DROP POLICY IF EXISTS "Anyone can add history" ON activity_history;
DROP POLICY IF EXISTS "Anyone can delete history" ON activity_history;

DO $$ BEGIN
  RAISE NOTICE '✅ Toutes les politiques supprimées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- DÉSACTIVER RLS SUR TOUTES LES TABLES
-- ============================================================================

ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_history DISABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '🔓 RLS DÉSACTIVÉ sur toutes les tables :';
  RAISE NOTICE '   ✅ user_profiles';
  RAISE NOTICE '   ✅ organizations';
  RAISE NOTICE '   ✅ organization_members';
  RAISE NOTICE '   ✅ activity_history';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

DO $$
DECLARE
  rls_enabled BOOLEAN;
  table_rec RECORD;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  FOR table_rec IN
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename IN ('user_profiles', 'organizations', 'organization_members', 'activity_history')
  LOOP
    RAISE NOTICE '📋 Table: %', table_rec.tablename;
    RAISE NOTICE '   RLS: %', 
      CASE 
        WHEN table_rec.rowsecurity THEN '🔒 ACTIVÉ' 
        ELSE '🔓 DÉSACTIVÉ' 
      END;
    RAISE NOTICE '';
  END LOOP;
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ MODE DÉVELOPPEMENT ACTIVÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '💡 AVANTAGES :';
  RAISE NOTICE '   ✅ Plus d''erreur de récursion';
  RAISE NOTICE '   ✅ Accès total aux données';
  RAISE NOTICE '   ✅ Parfait pour le développement';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   En mode développement, il n''y a PAS de restrictions';
  RAISE NOTICE '   Tous les utilisateurs peuvent accéder à toutes les données';
  RAISE NOTICE '   Ne JAMAIS utiliser en production !';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Rechargez l''application (Ctrl+Shift+R)';
  RAISE NOTICE '   2. Reconnectez-vous';
  RAISE NOTICE '   3. Exécutez /create-test-organization.sql';
  RAISE NOTICE '   4. Tout devrait fonctionner !';
  RAISE NOTICE '';
  RAISE NOTICE '🔐 POUR RÉACTIVER RLS EN PRODUCTION :';
  RAISE NOTICE '   Exécutez /enable-rls-production.sql (à créer)';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
