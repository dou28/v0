-- =========================================
-- FIX RLS - Permettre INSERT dans user_profiles
-- Date : 11 Janvier 2026
-- Résout : "new row violates row-level security policy"
-- =========================================

-- 🔍 Vérifier les policies INSERT actuelles
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'user_profiles' 
AND cmd = 'INSERT';

-- 🗑️ Supprimer les anciennes policies INSERT restrictives
DROP POLICY IF EXISTS "Users can insert own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can create users" ON user_profiles;

-- ✅ CRÉER UNE POLITIQUE SIMPLE POUR LES ADMINS
-- Les admins peuvent créer des profils pour n'importe qui
CREATE POLICY "Admins can create any user profile"
ON user_profiles
FOR INSERT
TO authenticated
WITH CHECK (
  -- L'utilisateur connecté est admin
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR
  -- Ou c'est son propre profil (lors du signup)
  auth.uid() = id
);

-- 🔍 Vérifier le résultat
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'user_profiles' 
AND cmd = 'INSERT';

-- ✅ Vous devriez voir :
-- "Admins can create any user profile" (INSERT)
