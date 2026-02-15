-- =========================================
-- FIX URGENCE - Récursion infinie
-- Date : 11 Janvier 2026
-- =========================================

-- 🗑️ SUPPRIMER LES POLITIQUES RÉCURSIVES
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Users can view their own memberships" ON organization_members;

-- ✅ CRÉER UNE POLITIQUE SIMPLE (sans récursion)
CREATE POLICY "Allow view organization members"
ON organization_members
FOR SELECT
TO authenticated
USING (
  -- Option 1 : C'est un admin global (vérifie user_profiles, PAS organization_members)
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : C'est ses propres memberships (condition simple, pas de sous-requête)
  user_id = auth.uid()
);

-- 🔍 Vérifier
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'organization_members' 
AND cmd = 'SELECT';

-- ✅ Vous devriez voir SEULEMENT :
-- "Allow view organization members" (SELECT)
