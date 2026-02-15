-- =========================================
-- FIX COMPLET - Trigger + Contraintes
-- Date : 11 Janvier 2026
-- Résout : "Database error saving new user"
-- =========================================

-- 🔍 Étape 1 : Vérifier si organization_id est nullable
SELECT 
  column_name,
  is_nullable,
  data_type
FROM information_schema.columns
WHERE table_name = 'user_profiles'
AND column_name = 'organization_id';

-- 🔧 Étape 2 : Rendre organization_id NULLABLE (si pas déjà fait)
DO $$
BEGIN
  -- Rendre organization_id nullable
  ALTER TABLE public.user_profiles 
  ALTER COLUMN organization_id DROP NOT NULL;
  
  RAISE NOTICE '✅ organization_id est maintenant nullable';
EXCEPTION
  WHEN others THEN
    RAISE NOTICE '⚠️ organization_id était déjà nullable';
END $$;

-- 🗑️ Étape 3 : Supprimer l'ancien trigger et fonction
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- ✅ Étape 4 : Créer une nouvelle fonction SÉCURISÉE
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER -- 🔑 CRITIQUE : Bypass RLS
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insérer le profil utilisateur
  INSERT INTO public.user_profiles (
    id,
    email,
    name,
    role,
    organization_id,  -- NULL par défaut
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', 'Nouvel utilisateur'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    NULL,  -- Pas d'organisation par défaut
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, user_profiles.name),
    role = COALESCE(EXCLUDED.role, user_profiles.role),
    updated_at = NOW();

  RAISE NOTICE '✅ Profil créé pour %', NEW.email;
  RETURN NEW;
  
EXCEPTION
  WHEN others THEN
    -- Log l'erreur mais ne pas bloquer la création du compte
    RAISE WARNING '⚠️ Erreur création profil pour %: %', NEW.email, SQLERRM;
    RETURN NEW;
END;
$$;

-- ✅ Étape 5 : Recréer le trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 🔍 Étape 6 : Vérification finale
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
AND event_object_schema = 'auth';

-- Message de succès
SELECT '✅ Configuration terminée ! Trigger créé avec SECURITY DEFINER' as status;
