-- =========================================
-- FIX RLS SELECT - user_profiles
-- Date : 11 Janvier 2026
-- Problème : Les rôles modifiés ne sont pas visibles après rechargement
-- =========================================

-- 🔍 1. Voir les politiques SELECT actuelles
SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'user_profiles'
AND cmd = 'SELECT'
ORDER BY policyname;

-- =========================================
-- SOLUTION : Politique SELECT permissive
-- =========================================

-- ✅ Permettre à TOUS les utilisateurs authentifiés de VOIR tous les profils
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON user_profiles;

CREATE POLICY "Authenticated users can view all profiles"
ON user_profiles
FOR SELECT
TO authenticated
USING (true);  -- Tout le monde peut voir tous les profils

-- Alternative : Si vous voulez restreindre un peu plus
/*
CREATE POLICY "Authenticated users can view all profiles"
ON user_profiles
FOR SELECT
TO authenticated
USING (
  -- L'utilisateur peut voir son propre profil
  id = auth.uid()
  OR
  -- Ou si c'est un admin, il peut voir tous les profils
  EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
);
*/

-- 🔍 2. Vérifier que la politique a été créée
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'user_profiles' 
AND cmd = 'SELECT';

-- 🔍 3. Test : Lire tous les profils
SELECT id, name, email, role
FROM user_profiles
ORDER BY created_at DESC
LIMIT 5;

-- Vous devriez voir TOUS les profils avec leurs VRAIS rôles
