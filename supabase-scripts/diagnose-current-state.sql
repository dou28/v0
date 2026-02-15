-- ============================================================================
-- DIAGNOSTIC COMPLET DE L'ÉTAT ACTUEL
-- ============================================================================
-- Ce script affiche toutes les informations nécessaires pour diagnostiquer
-- les problèmes de profils utilisateurs
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  profile_count INT;
  missing_count INT;
  org_policies INT;
  profile_policies INT;
  member_policies INT;
  functions_count INT;
  trigger_exists BOOLEAN;
  rls_enabled_profiles BOOLEAN;
  rls_enabled_members BOOLEAN;
  rls_enabled_orgs BOOLEAN;
  rec RECORD;
  user_email TEXT;
  user_created TIMESTAMP;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 DIAGNOSTIC COMPLET';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- ========================================================================
  -- PARTIE 1 : UTILISATEURS ET PROFILS
  -- ========================================================================
  RAISE NOTICE '👥 UTILISATEURS ET PROFILS :';
  RAISE NOTICE '────────────────────────────────────────────────────────';
  
  SELECT COUNT(*) INTO user_count FROM auth.users;
  SELECT COUNT(*) INTO profile_count FROM public.user_profiles;
  SELECT COUNT(*) INTO missing_count
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    WHERE up.id IS NULL;
  
  RAISE NOTICE '   • Utilisateurs dans auth.users : %', user_count;
  RAISE NOTICE '   • Profils dans user_profiles : %', profile_count;
  RAISE NOTICE '   • Profils manquants : %', CASE WHEN missing_count = 0 THEN '✅ 0' ELSE '❌ ' || missing_count END;
  
  -- Afficher les utilisateurs sans profil
  IF missing_count > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE '   ⚠️  Utilisateurs sans profil :';
    FOR rec IN (
      SELECT au.id, au.email, au.created_at
      FROM auth.users au
      LEFT JOIN public.user_profiles up ON au.id = up.id
      WHERE up.id IS NULL
      ORDER BY au.created_at DESC
      LIMIT 5
    ) LOOP
      RAISE NOTICE '      • % (créé le %)', rec.email, rec.created_at::date;
    END LOOP;
  END IF;
  
  -- ========================================================================
  -- PARTIE 2 : RLS (Row Level Security)
  -- ========================================================================
  RAISE NOTICE '';
  RAISE NOTICE '🔒 ROW LEVEL SECURITY (RLS) :';
  RAISE NOTICE '────────────────────────────────────────────────────────';
  
  -- Vérifier si RLS est activé
  SELECT relrowsecurity INTO rls_enabled_profiles
    FROM pg_class WHERE relname = 'user_profiles';
  SELECT relrowsecurity INTO rls_enabled_members
    FROM pg_class WHERE relname = 'organization_members';
  SELECT relrowsecurity INTO rls_enabled_orgs
    FROM pg_class WHERE relname = 'organizations';
  
  RAISE NOTICE '   • RLS user_profiles : %', 
    CASE WHEN rls_enabled_profiles THEN '✅ ACTIVÉ' ELSE '❌ DÉSACTIVÉ' END;
  RAISE NOTICE '   • RLS organization_members : %', 
    CASE WHEN rls_enabled_members THEN '✅ ACTIVÉ' ELSE '❌ DÉSACTIVÉ' END;
  RAISE NOTICE '   • RLS organizations : %', 
    CASE WHEN rls_enabled_orgs THEN '✅ ACTIVÉ' ELSE '❌ DÉSACTIVÉ' END;
  
  -- ========================================================================
  -- PARTIE 3 : POLITIQUES RLS
  -- ========================================================================
  RAISE NOTICE '';
  RAISE NOTICE '📋 POLITIQUES RLS :';
  RAISE NOTICE '────────────────────────────────────────────────────────';
  
  SELECT COUNT(*) INTO profile_policies
    FROM pg_policies WHERE tablename = 'user_profiles';
  SELECT COUNT(*) INTO member_policies
    FROM pg_policies WHERE tablename = 'organization_members';
  SELECT COUNT(*) INTO org_policies
    FROM pg_policies WHERE tablename = 'organizations';
  
  RAISE NOTICE '   • user_profiles : % politique(s)', profile_policies;
  RAISE NOTICE '   • organization_members : % politique(s)', member_policies;
  RAISE NOTICE '   • organizations : % politique(s)', org_policies;
  
  -- Afficher les politiques user_profiles
  IF profile_policies > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE '   Détails des politiques user_profiles :';
    FOR rec IN (
      SELECT policyname, cmd
      FROM pg_policies 
      WHERE tablename = 'user_profiles'
      ORDER BY policyname
    ) LOOP
      RAISE NOTICE '      • % (%)', rec.policyname, rec.cmd;
    END LOOP;
  END IF;
  
  -- ========================================================================
  -- PARTIE 4 : FONCTIONS SECURITY DEFINER
  -- ========================================================================
  RAISE NOTICE '';
  RAISE NOTICE '⚙️  FONCTIONS SECURITY DEFINER :';
  RAISE NOTICE '────────────────────────────────────────────────────────';
  
  SELECT COUNT(*) INTO functions_count
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname IN ('user_is_org_member', 'user_is_org_admin', 'get_user_org_ids');
  
  RAISE NOTICE '   • Fonctions créées : %/3', functions_count;
  
  FOR rec IN (
    SELECT p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.proname IN ('user_is_org_member', 'user_is_org_admin', 'get_user_org_ids')
    ORDER BY p.proname
  ) LOOP
    RAISE NOTICE '      ✅ %', rec.proname;
  END LOOP;
  
  -- Fonctions manquantes
  IF functions_count < 3 THEN
    RAISE NOTICE '';
    RAISE NOTICE '   ⚠️  Fonctions manquantes :';
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'user_is_org_member') THEN
      RAISE NOTICE '      ❌ user_is_org_member';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'user_is_org_admin') THEN
      RAISE NOTICE '      ❌ user_is_org_admin';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_user_org_ids') THEN
      RAISE NOTICE '      ❌ get_user_org_ids';
    END IF;
  END IF;
  
  -- ========================================================================
  -- PARTIE 5 : TRIGGERS
  -- ========================================================================
  RAISE NOTICE '';
  RAISE NOTICE '🔔 TRIGGERS :';
  RAISE NOTICE '────────────────────────────────────────────────────────';
  
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  RAISE NOTICE '   • on_auth_user_created : %', 
    CASE WHEN trigger_exists THEN '✅ ACTIF' ELSE '❌ MANQUANT' END;
  
  IF trigger_exists THEN
    FOR rec IN (
      SELECT 
        t.tgname,
        p.proname as function_name
      FROM pg_trigger t
      JOIN pg_proc p ON t.tgfoid = p.oid
      WHERE t.tgname = 'on_auth_user_created'
    ) LOOP
      RAISE NOTICE '      Fonction : %', rec.function_name;
    END LOOP;
  END IF;
  
  -- Vérifier si la fonction du trigger existe
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_user_profile') THEN
    RAISE WARNING '   ⚠️  Fonction create_user_profile MANQUANTE !';
  ELSE
    RAISE NOTICE '   ✅ Fonction create_user_profile existe';
  END IF;
  
  -- ========================================================================
  -- PARTIE 6 : RECOMMANDATIONS
  -- ========================================================================
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '💡 RECOMMANDATIONS :';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  IF missing_count > 0 THEN
    RAISE WARNING '⚠️  ACTION REQUISE : % utilisateur(s) sans profil', missing_count;
    RAISE NOTICE '   👉 Exécutez : /fix-profile-insert-policy.sql';
  END IF;
  
  IF profile_policies < 4 THEN
    RAISE WARNING '⚠️  SÉCURITÉ : Politiques user_profiles insuffisantes (%/4)', profile_policies;
    RAISE NOTICE '   👉 Exécutez : /fix-profile-insert-policy.sql';
  END IF;
  
  IF functions_count < 3 THEN
    RAISE WARNING '⚠️  SÉCURITÉ : Fonctions SECURITY DEFINER manquantes (%/3)', functions_count;
    RAISE NOTICE '   👉 Exécutez : /fix-all-errors.sql';
  END IF;
  
  IF NOT trigger_exists THEN
    RAISE WARNING '⚠️  AUTOMATISATION : Trigger de création de profil manquant';
    RAISE NOTICE '   👉 Exécutez : /fix-profile-insert-policy.sql';
  END IF;
  
  IF missing_count = 0 AND profile_policies >= 4 AND functions_count = 3 AND trigger_exists THEN
    RAISE NOTICE '✅ TOUT EST PARFAIT !';
    RAISE NOTICE '';
    RAISE NOTICE 'Votre configuration est correcte. Si vous rencontrez encore';
    RAISE NOTICE 'des erreurs, essayez de :';
    RAISE NOTICE '   1. Vous déconnecter';
    RAISE NOTICE '   2. Vider le cache (Ctrl+Shift+R)';
    RAISE NOTICE '   3. Vous reconnecter';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
