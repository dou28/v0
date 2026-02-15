-- 🔍 DIAGNOSTIC : Mon Compte & Paramètres
-- Ce script vérifie que tout est configuré pour ces pages

-- ============================================
-- 1️⃣ VÉRIFIER USER_PROFILES
-- ============================================
SELECT 
  '1️⃣ USER_PROFILES' as diagnostic,
  COUNT(*) as total_users,
  COUNT(CASE WHEN name IS NOT NULL AND name != '' THEN 1 END) as users_with_name,
  COUNT(CASE WHEN role IS NOT NULL THEN 1 END) as users_with_role
FROM user_profiles;

-- Voir les données de l'utilisateur actuel
SELECT 
  '👤 MON PROFIL' as diagnostic,
  id,
  name,
  email,
  role,
  created_at
FROM user_profiles
WHERE email = auth.email()
LIMIT 1;

-- ============================================
-- 2️⃣ VÉRIFIER USER_SETTINGS
-- ============================================

-- Vérifier si la table existe
SELECT 
  '2️⃣ USER_SETTINGS TABLE' as diagnostic,
  EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_settings'
  ) as table_exists;

-- Compter les paramètres
SELECT 
  '📊 SETTINGS COUNT' as diagnostic,
  COUNT(*) as total_settings,
  COUNT(CASE WHEN theme IS NOT NULL THEN 1 END) as with_theme,
  COUNT(CASE WHEN language IS NOT NULL THEN 1 END) as with_language
FROM user_settings;

-- Voir les paramètres de l'utilisateur actuel
SELECT 
  '⚙️ MES PARAMÈTRES' as diagnostic,
  user_id,
  theme,
  language,
  email_notifications,
  push_notifications,
  weekly_report,
  monthly_report,
  updated_at
FROM user_settings
WHERE user_id = auth.uid();

-- ============================================
-- 3️⃣ VÉRIFIER RLS POLICIES
-- ============================================

-- Policies sur user_profiles
SELECT 
  '🔒 RLS USER_PROFILES' as diagnostic,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY policyname;

-- Policies sur user_settings
SELECT 
  '🔒 RLS USER_SETTINGS' as diagnostic,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_settings'
ORDER BY policyname;

-- ============================================
-- 4️⃣ TESTER ACCÈS
-- ============================================

-- Peut-on lire notre profil ?
SELECT 
  '✅ TEST READ PROFILE' as test,
  CASE 
    WHEN EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid())
    THEN 'OK - Profil accessible'
    ELSE '❌ ERREUR - Profil non accessible'
  END as resultat;

-- Peut-on lire nos paramètres ?
SELECT 
  '✅ TEST READ SETTINGS' as test,
  CASE 
    WHEN EXISTS (SELECT 1 FROM user_settings WHERE user_id = auth.uid())
    THEN 'OK - Paramètres accessibles'
    ELSE 'ℹ️ Pas de paramètres (sera créé au premier usage)'
  END as resultat;

-- ============================================
-- 5️⃣ COLONNES DES TABLES
-- ============================================

-- Colonnes de user_profiles
SELECT 
  '📋 COLONNES USER_PROFILES' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

-- Colonnes de user_settings
SELECT 
  '📋 COLONNES USER_SETTINGS' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'user_settings'
ORDER BY ordinal_position;
