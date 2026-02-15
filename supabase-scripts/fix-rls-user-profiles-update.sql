-- =========================================
-- DIAGNOSTIC RLS - user_profiles
-- Date : 11 Janvier 2026
-- =========================================

-- 🔍 1. Voir toutes les politiques sur user_profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY cmd, policyname;

-- 🔍 2. Vérifier si RLS est activé
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'user_profiles';

-- 🔍 3. Test : Essayer de mettre à jour le rôle manuellement
-- ATTENTION : Remplacez l'ID par celui de l'utilisateur
-- ID dans les logs : 474d2b2d-8f25-4459-bfe9-32ac14629b51

UPDATE user_profiles
SET role = 'reader'
WHERE id = '474d2b2d-8f25-4459-bfe9-32ac14629b51'
RETURNING *;

-- Si vous voyez une erreur "permission denied" ou si aucune ligne n'est retournée,
-- c'est confirmé que c'est un problème de RLS.

-- 🔍 4. Voir le rôle actuel de l'utilisateur
SELECT id, name, email, role
FROM user_profiles
WHERE id = '474d2b2d-8f25-4459-bfe9-32ac14629b51';

-- =========================================
-- SOLUTION : Politique RLS permissive
-- =========================================

-- ⚠️ Option A : Désactiver RLS temporairement (DANGEREUX, pour test uniquement)
-- ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- ✅ Option B : Ajouter une politique qui autorise les admins à modifier les rôles
DROP POLICY IF EXISTS "Admins can update all user roles" ON user_profiles;

CREATE POLICY "Admins can update all user roles"
ON user_profiles
FOR UPDATE
TO authenticated
USING (
  -- Condition : L'utilisateur qui fait la mise à jour doit être admin
  EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
)
WITH CHECK (
  -- Condition : On peut tout modifier SAUF empêcher un admin de rester admin
  -- (pour éviter qu'un admin se retire ses propres droits par accident)
  CASE 
    WHEN id = auth.uid() THEN role IN ('admin', 'creator')
    ELSE true
  END
);

-- 🔍 5. Vérifier que la politique a été créée
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'user_profiles' 
AND policyname = 'Admins can update all user roles';

-- 🔍 6. Re-tester la mise à jour
UPDATE user_profiles
SET role = 'reader'
WHERE id = '474d2b2d-8f25-4459-bfe9-32ac14629b51'
RETURNING *;

-- Si maintenant vous voyez une ligne retournée avec role = 'reader', c'est réglé !
