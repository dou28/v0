-- ============================================
-- SCRIPT DE VÉRIFICATION DE LA CONFIGURATION
-- DES UTILISATEURS
-- ============================================

-- 1. Vérifier les utilisateurs existants dans Supabase Auth
SELECT 
  id,
  email,
  raw_user_meta_data->>'name' as name,
  raw_user_meta_data->>'role' as role,
  created_at,
  last_sign_in_at,
  confirmed_at,
  banned_until
FROM auth.users
ORDER BY created_at DESC;

-- 2. Vérifier les profils utilisateurs
SELECT 
  id,
  name,
  is_online,
  last_seen,
  created_at,
  updated_at
FROM user_profiles
ORDER BY created_at DESC;

-- 3. Vérifier les utilisateurs qui n'ont pas de profil (devrait être vide)
SELECT 
  u.id,
  u.email,
  u.raw_user_meta_data->>'name' as name
FROM auth.users u
LEFT JOIN user_profiles p ON u.id = p.id
WHERE p.id IS NULL;

-- 4. Compter les utilisateurs par rôle
SELECT 
  raw_user_meta_data->>'role' as role,
  COUNT(*) as count
FROM auth.users
GROUP BY raw_user_meta_data->>'role';

-- 5. Lister les utilisateurs bannis
SELECT 
  id,
  email,
  raw_user_meta_data->>'name' as name,
  banned_until
FROM auth.users
WHERE banned_until IS NOT NULL;

-- 6. Vérifier la structure de la table user_profiles
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 7. Vérifier les politiques RLS sur user_profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_profiles';

-- 8. Statistiques globales
SELECT 
  'Total utilisateurs' as metric,
  COUNT(*) as value
FROM auth.users
UNION ALL
SELECT 
  'Utilisateurs confirmés',
  COUNT(*)
FROM auth.users
WHERE confirmed_at IS NOT NULL
UNION ALL
SELECT 
  'Utilisateurs bannis',
  COUNT(*)
FROM auth.users
WHERE banned_until IS NOT NULL
UNION ALL
SELECT 
  'Profils créés',
  COUNT(*)
FROM user_profiles
UNION ALL
SELECT 
  'Utilisateurs en ligne',
  COUNT(*)
FROM user_profiles
WHERE is_online = true;
