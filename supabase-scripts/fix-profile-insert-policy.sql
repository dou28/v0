-- ============================================================================
-- FIX URGENT : Correction de la politique INSERT pour user_profiles
-- ============================================================================
-- Ce script corrige l'erreur "new row violates row-level security policy"
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION POLITIQUE INSERT user_profiles';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PARTIE 1 : VÉRIFIER ET CORRIGER LES POLITIQUES user_profiles
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📝 Étape 1/3 : Suppression des anciennes politiques...';
END $$;

-- Supprimer toutes les politiques existantes
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view organization members profiles" ON user_profiles;
DROP POLICY IF EXISTS "view_org_members_profiles" ON user_profiles;
DROP POLICY IF EXISTS "view_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "insert_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "update_own_profile" ON user_profiles;

DO $$ BEGIN
  RAISE NOTICE '   ✅ Anciennes politiques supprimées';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 2/3 : Création des nouvelles politiques...';
END $$;

-- Créer les politiques correctes
-- 1. SELECT : Voir son propre profil
CREATE POLICY "view_own_profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- 2. SELECT : Voir les profils des membres de ses organisations
CREATE POLICY "view_org_members_profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT om.user_id 
      FROM organization_members om
      WHERE om.organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
      )
    )
  );

-- 3. INSERT : Permettre la création de son propre profil
CREATE POLICY "insert_own_profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- 4. UPDATE : Permettre la modification de son propre profil
CREATE POLICY "update_own_profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DO $$ BEGIN
  RAISE NOTICE '   ✅ Nouvelles politiques créées';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Étape 3/3 : Vérification du trigger...';
END $$;

-- ============================================================================
-- PARTIE 2 : VÉRIFIER ET RECRÉER LE TRIGGER
-- ============================================================================

-- Recréer la fonction de trigger
CREATE OR REPLACE FUNCTION public.create_user_profile()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, name, is_online, last_seen)
  VALUES (
    NEW.id, 
    COALESCE(
      NEW.raw_user_meta_data->>'name',
      NEW.email,
      'Utilisateur'
    ),
    false,
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recréer le trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_user_profile();

DO $$ BEGIN
  RAISE NOTICE '   ✅ Trigger vérifié et reconfiguré';
END $$;

-- ============================================================================
-- PARTIE 3 : CRÉER LES PROFILS MANQUANTS POUR UTILISATEURS EXISTANTS
-- ============================================================================

DO $$ 
DECLARE
  created_count INT;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📝 Création des profils manquants...';
  
  WITH inserted AS (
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
    WHERE up.id IS NULL
    RETURNING *
  )
  SELECT COUNT(*) INTO created_count FROM inserted;
  
  RAISE NOTICE '   ✅ % profil(s) créé(s)', created_count;
END $$;

-- ============================================================================
-- VÉRIFICATION FINALE
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  profile_count INT;
  missing_count INT;
  policies_count INT;
  trigger_exists BOOLEAN;
BEGIN
  -- Compter les utilisateurs et profils
  SELECT COUNT(*) INTO user_count FROM auth.users;
  SELECT COUNT(*) INTO profile_count FROM public.user_profiles;
  SELECT COUNT(*) INTO missing_count
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    WHERE up.id IS NULL;
  
  -- Compter les politiques
  SELECT COUNT(*) INTO policies_count
    FROM pg_policies 
    WHERE tablename = 'user_profiles';
  
  -- Vérifier le trigger
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ VÉRIFICATION FINALE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 STATISTIQUES :';
  RAISE NOTICE '   • Utilisateurs auth.users : %', user_count;
  RAISE NOTICE '   • Profils user_profiles : %', profile_count;
  RAISE NOTICE '   • Profils manquants : %', missing_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔒 SÉCURITÉ :';
  RAISE NOTICE '   • Politiques RLS actives : %', policies_count;
  RAISE NOTICE '   • Trigger auto-création : %', 
    CASE WHEN trigger_exists THEN '✅ ACTIF' ELSE '❌ MANQUANT' END;
  RAISE NOTICE '';
  
  IF missing_count = 0 AND policies_count >= 4 AND trigger_exists THEN
    RAISE NOTICE '✅ TOUT EST PARFAIT !';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 ACTIONS À FAIRE :';
    RAISE NOTICE '   1. Rechargez votre application (F5 ou Ctrl+R)';
    RAISE NOTICE '   2. Reconnectez-vous';
    RAISE NOTICE '   3. Le profil devrait se charger automatiquement';
    RAISE NOTICE '';
    RAISE NOTICE '💡 Si problème persiste :';
    RAISE NOTICE '   • Déconnectez-vous complètement';
    RAISE NOTICE '   • Videz le cache (Ctrl+Shift+R)';
    RAISE NOTICE '   • Reconnectez-vous';
  ELSE
    RAISE WARNING '⚠️  Problèmes détectés :';
    IF missing_count > 0 THEN
      RAISE WARNING '   • % profil(s) manquant(s) - CONTACTEZ LE SUPPORT', missing_count;
    END IF;
    IF policies_count < 4 THEN
      RAISE WARNING '   • Politiques insuffisantes : %/4', policies_count;
    END IF;
    IF NOT trigger_exists THEN
      RAISE WARNING '   • Trigger manquant';
    END IF;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
