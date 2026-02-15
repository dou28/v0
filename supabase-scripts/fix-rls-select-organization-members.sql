-- =========================================
-- FIX RLS SELECT - organization_members
-- Date : 11 Janvier 2026
-- Problème : On ne voit pas les membres des organisations
-- =========================================

-- 🔍 1. Voir les politiques SELECT actuelles
SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'organization_members'
AND cmd = 'SELECT'
ORDER BY policyname;

-- =========================================
-- SOLUTION : Politique SELECT permissive
-- =========================================

-- ✅ Permettre de VOIR les membres des organisations
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;

CREATE POLICY "Users can view organization members"
ON organization_members
FOR SELECT
TO authenticated
USING (
  -- Option 1 : L'utilisateur est admin global
  EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : L'utilisateur est membre de cette organisation
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
  )
  OR
  -- Option 3 : C'est ses propres memberships
  user_id = auth.uid()
);

-- 🔍 2. Vérifier que la politique a été créée
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'organization_members' 
AND cmd = 'SELECT';

-- 🔍 3. Test : Lire les membres de l'organisation "Marchand & CO"
SELECT 
  om.user_id,
  om.organization_id,
  om.role,
  up.name as user_name,
  o.name as org_name
FROM organization_members om
LEFT JOIN user_profiles up ON up.id = om.user_id
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.organization_id = 'abf6a3a9-3549-40d5-80d2-81d79c888d36'  -- Marchand & CO
ORDER BY om.created_at DESC;

-- Vous devriez maintenant VOIR l'utilisateur hellodu28@gmail.com dans cette organisation !

-- 🔍 4. Voir tous les membres de toutes les organisations (admin uniquement)
SELECT 
  o.name as organisation,
  up.name as utilisateur,
  om.role,
  om.created_at
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
LEFT JOIN user_profiles up ON up.id = om.user_id
ORDER BY o.name, om.created_at DESC;
