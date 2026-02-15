-- Script pour corriger les politiques RLS pour permettre la création d'utilisateurs
-- À exécuter dans l'éditeur SQL de Supabase

-- =============================================
-- 1. POLITIQUES POUR user_profiles
-- =============================================

-- Permettre aux utilisateurs authentifiés de créer leur propre profil
DROP POLICY IF EXISTS "Users can create their own profile" ON user_profiles;
CREATE POLICY "Users can create their own profile"
ON user_profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Permettre aux admins de créer des profils pour d'autres utilisateurs
DROP POLICY IF EXISTS "Admins can create profiles" ON user_profiles;
CREATE POLICY "Admins can create profiles"
ON user_profiles
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- Permettre aux admins de modifier tous les profils
DROP POLICY IF EXISTS "Admins can update all profiles" ON user_profiles;
CREATE POLICY "Admins can update all profiles"
ON user_profiles
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- Permettre aux utilisateurs de modifier leur propre profil
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
CREATE POLICY "Users can update own profile"
ON user_profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id);

-- Permettre à tous de lire les profils
DROP POLICY IF EXISTS "Anyone can read profiles" ON user_profiles;
CREATE POLICY "Anyone can read profiles"
ON user_profiles
FOR SELECT
TO authenticated
USING (true);

-- =============================================
-- 2. POLITIQUES POUR user_settings
-- =============================================

-- Permettre aux utilisateurs de créer leurs propres paramètres
DROP POLICY IF EXISTS "Users can create their own settings" ON user_settings;
CREATE POLICY "Users can create their own settings"
ON user_settings
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Permettre aux admins de créer des paramètres pour d'autres utilisateurs
DROP POLICY IF EXISTS "Admins can create settings" ON user_settings;
CREATE POLICY "Admins can create settings"
ON user_settings
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- Permettre aux utilisateurs de lire leurs propres paramètres
DROP POLICY IF EXISTS "Users can read own settings" ON user_settings;
CREATE POLICY "Users can read own settings"
ON user_settings
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Permettre aux admins de lire tous les paramètres
DROP POLICY IF EXISTS "Admins can read all settings" ON user_settings;
CREATE POLICY "Admins can read all settings"
ON user_settings
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- Permettre aux utilisateurs de modifier leurs propres paramètres
DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;
CREATE POLICY "Users can update own settings"
ON user_settings
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Permettre aux admins de modifier tous les paramètres
DROP POLICY IF EXISTS "Admins can update all settings" ON user_settings;
CREATE POLICY "Admins can update all settings"
ON user_settings
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  )
);

-- =============================================
-- 3. VÉRIFICATION
-- =============================================

-- Afficher toutes les politiques pour user_profiles
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY policyname;

-- Afficher toutes les politiques pour user_settings
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'user_settings'
ORDER BY policyname;
