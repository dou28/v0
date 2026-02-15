-- =========================================
-- FIX - Corriger le trigger handle_new_user
-- Date : 11 Janvier 2026
-- Corrige l'erreur "Database error saving new user"
-- =========================================

-- 🗑️ OPTION A : Désactiver temporairement le trigger
-- (Décommentez ces lignes si vous voulez désactiver)
/*
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
*/

-- ✅ OPTION B : Recréer le trigger CORRECTEMENT
-- (avec bypass de RLS et gestion d'erreurs)

-- 1. Supprimer l'ancien trigger et fonction
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- 2. Créer une nouvelle fonction avec SECURITY DEFINER (bypass RLS)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER -- 🔑 IMPORTANT : Permet de bypass les RLS
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insérer le profil utilisateur avec les données du metadata
  INSERT INTO public.user_profiles (
    id,
    email,
    name,
    role,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', 'Utilisateur'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = COALESCE(EXCLUDED.name, user_profiles.name),
    updated_at = NOW();

  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log l'erreur mais ne pas bloquer la création du compte
    RAISE WARNING 'Erreur création profil pour %: %', NEW.email, SQLERRM;
    RETURN NEW;
END;
$$;

-- 3. Recréer le trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 🔍 Vérifier
SELECT 
  trigger_name,
  event_manipulation,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'users'
AND event_object_schema = 'auth';

-- ✅ Vous devriez voir :
-- "on_auth_user_created" (AFTER INSERT)
