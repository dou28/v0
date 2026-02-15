-- =========================================
-- DIAGNOSTIC - Trigger handle_new_user
-- Date : 11 Janvier 2026
-- Vérifie si un trigger crée automatiquement les profils
-- =========================================

-- 🔍 1. Vérifier les triggers sur auth.users
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
AND event_object_schema = 'auth';

-- 🔍 2. Vérifier la fonction handle_new_user si elle existe
SELECT 
  proname as function_name,
  prosrc as function_code
FROM pg_proc
WHERE proname LIKE '%new_user%'
OR proname LIKE '%user_created%';

-- 🔍 3. Vérifier les contraintes sur user_profiles
SELECT 
  conname as constraint_name,
  contype as constraint_type
FROM pg_constraint
WHERE conrelid = 'public.user_profiles'::regclass;
