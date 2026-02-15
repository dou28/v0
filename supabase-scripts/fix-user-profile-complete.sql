-- ============================================================================
-- FIX COMPLET: Profil utilisateur manquant + Permissions
-- ============================================================================

-- ============================================================================
-- PARTIE 1 : Créer les profils manquants
-- ============================================================================

-- Insérer les profils manquants pour tous les utilisateurs existants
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
-- PARTIE 2 : Ajouter la politique INSERT pour que les utilisateurs puissent
--            créer leur propre profil s'il est manquant
-- ============================================================================

-- Supprimer l'ancienne politique INSERT si elle existe
DROP POLICY IF EXISTS "Users can insert their own profile" ON user_profiles;

-- Créer la nouvelle politique INSERT
CREATE POLICY "Users can insert their own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ============================================================================
-- PARTIE 3 : Vérifier et corriger le trigger
-- ============================================================================

-- Recréer la fonction du trigger pour s'assurer qu'elle fonctionne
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

-- Recréer le trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_profile();

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  profile_count INT;
  missing_count INT;
  trigger_exists BOOLEAN;
  insert_policy_exists BOOLEAN;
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
  
  -- Vérifier que le trigger existe
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) INTO trigger_exists;
  
  -- Vérifier que la politique INSERT existe
  SELECT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_profiles' 
      AND policyname = 'Users can insert their own profile'
  ) INTO insert_policy_exists;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ FIX PROFILS UTILISATEURS TERMINÉ !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 STATISTIQUES :';
  RAISE NOTICE '   • Utilisateurs totaux : %', user_count;
  RAISE NOTICE '   • Profils créés : %', profile_count;
  RAISE NOTICE '   • Profils manquants : %', missing_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔧 CONFIGURATION :';
  RAISE NOTICE '   • Trigger auto-création : %', 
    CASE WHEN trigger_exists THEN '✅ Actif' ELSE '❌ Manquant' END;
  RAISE NOTICE '   • Politique INSERT : %', 
    CASE WHEN insert_policy_exists THEN '✅ Activée' ELSE '❌ Manquante' END;
  RAISE NOTICE '';
  
  IF missing_count = 0 AND trigger_exists AND insert_policy_exists THEN
    RAISE NOTICE '✅ TOUT EST PARFAIT !';
    RAISE NOTICE '   → Tous les utilisateurs ont un profil';
    RAISE NOTICE '   → Les nouveaux utilisateurs auront automatiquement un profil';
    RAISE NOTICE '   → Les utilisateurs peuvent créer leur profil si manquant';
  ELSE
    IF missing_count > 0 THEN
      RAISE WARNING '⚠️  Il reste % profil(s) manquant(s)', missing_count;
    END IF;
    IF NOT trigger_exists THEN
      RAISE WARNING '⚠️  Le trigger de création automatique est manquant';
    END IF;
    IF NOT insert_policy_exists THEN
      RAISE WARNING '⚠️  La politique INSERT est manquante';
    END IF;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Rechargez votre application (Ctrl+Shift+R)';
  RAISE NOTICE '   2. Reconnectez-vous';
  RAISE NOTICE '   3. L''erreur devrait avoir disparu !';
  RAISE NOTICE '';
  RAISE NOTICE '💡 Le profil sera créé automatiquement si manquant';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- AFFICHER LES PROFILS
-- ============================================================================

SELECT 
  up.id,
  up.name,
  au.email,
  up.is_online,
  up.created_at
FROM public.user_profiles up
JOIN auth.users au ON au.id = up.id
ORDER BY up.created_at DESC;
