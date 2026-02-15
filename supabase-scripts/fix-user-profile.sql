-- ============================================================================
-- FIX: Profil utilisateur manquant
-- ============================================================================
-- Ce script crée les profils utilisateurs manquants
-- ============================================================================

-- ============================================================================
-- SOLUTION 1 : Créer les profils pour tous les utilisateurs existants
-- ============================================================================

-- Insérer les profils manquants pour tous les utilisateurs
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

-- ============================================================================
-- VÉRIFICATION : Vérifier que tous les utilisateurs ont un profil
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  profile_count INT;
  missing_count INT;
BEGIN
  -- Compter les utilisateurs
  SELECT COUNT(*) INTO user_count FROM auth.users;
  
  -- Compter les profils
  SELECT COUNT(*) INTO profile_count FROM public.user_profiles;
  
  -- Compter les profils manquants
  SELECT COUNT(*) INTO missing_count
  FROM auth.users au
  LEFT JOIN public.user_profiles up ON au.id = up.id
  WHERE up.id IS NULL;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ PROFILS UTILISATEURS CRÉÉS !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 STATISTIQUES :';
  RAISE NOTICE '   • Utilisateurs totaux : %', user_count;
  RAISE NOTICE '   • Profils créés : %', profile_count;
  RAISE NOTICE '   • Profils manquants : %', missing_count;
  RAISE NOTICE '';
  
  IF missing_count = 0 THEN
    RAISE NOTICE '✅ Tous les utilisateurs ont un profil !';
  ELSE
    RAISE WARNING '⚠️  Il reste % profil(s) manquant(s) !', missing_count;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Rechargez votre application (Ctrl+Shift+R)';
  RAISE NOTICE '   2. Reconnectez-vous';
  RAISE NOTICE '   3. L''erreur devrait avoir disparu !';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- BONUS : Vérifier que le trigger fonctionne
-- ============================================================================

-- Vérifier que le trigger existe
DO $$
DECLARE
  trigger_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  IF trigger_exists THEN
    RAISE NOTICE '✅ Trigger "on_auth_user_created" existe et est actif';
    RAISE NOTICE '   → Les nouveaux utilisateurs auront automatiquement un profil';
  ELSE
    RAISE WARNING '⚠️  Trigger "on_auth_user_created" manquant !';
    RAISE NOTICE '   → Exécutez /setup-supabase-complete.sql pour le créer';
  END IF;
END $$;

-- ============================================================================
-- AFFICHER LES PROFILS CRÉÉS
-- ============================================================================

SELECT 
  up.id,
  up.name,
  au.email,
  up.created_at
FROM public.user_profiles up
JOIN auth.users au ON au.id = up.id
ORDER BY up.created_at DESC;
