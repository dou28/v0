-- =========================================
-- FIX RLS - organization_members
-- Date : 11 Janvier 2026
-- Permet aux admins de modifier les rôles dans les organisations
-- =========================================

-- 🔍 1. Voir les politiques actuelles sur organization_members
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'organization_members'
AND cmd = 'UPDATE'
ORDER BY policyname;

-- =========================================
-- SOLUTION : Politique RLS pour les organisations
-- =========================================

-- ✅ Supprimer les anciennes politiques conflictuelles (si elles existent)
DROP POLICY IF EXISTS "Org admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Only org admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "update_members_if_admin" ON organization_members;

-- ✅ Créer une nouvelle politique claire
CREATE POLICY "Admins can update organization member roles"
ON organization_members
FOR UPDATE
TO authenticated
USING (
  -- Conditions pour MODIFIER un membre :
  -- Option 1 : L'utilisateur est un admin global (dans user_profiles)
  EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : L'utilisateur est admin/creator dans CETTE organisation
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
)
WITH CHECK (
  -- Vérifications après la mise à jour :
  -- 1. On ne peut pas retirer le rôle 'creator' (protection du créateur)
  (role != 'creator' OR 
   EXISTS (
     SELECT 1 FROM organization_members om_old
     WHERE om_old.organization_id = organization_members.organization_id
     AND om_old.user_id = organization_members.user_id
     AND om_old.role = 'creator'
   )
  )
  AND
  -- 2. Il doit toujours rester au moins un admin dans l'organisation
  (role IN ('admin', 'creator') OR
   EXISTS (
     SELECT 1 FROM organization_members om_admin
     WHERE om_admin.organization_id = organization_members.organization_id
     AND om_admin.role IN ('admin', 'creator')
     AND om_admin.user_id != organization_members.user_id
   )
  )
);

-- 🔍 2. Vérifier que la politique a été créée
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'organization_members' 
AND policyname = 'Admins can update organization member roles';

-- 🔍 3. Test : Modifier le rôle d'un membre (remplacez les IDs)
-- Utilisez un ID d'organisation et un ID d'utilisateur de votre base

-- EXEMPLE (à adapter) :
/*
UPDATE organization_members
SET role = 'admin'
WHERE organization_id = 'VOTRE_ORG_ID'
AND user_id = '474d2b2d-8f25-4459-bfe9-32ac14629b51'
RETURNING *;
*/

-- Si vous voyez une ligne retournée, c'est bon !

-- =========================================
-- BONUS : Politique pour l'ajout de membres
-- =========================================

-- ✅ Permettre aux admins d'ajouter des membres
DROP POLICY IF EXISTS "Admins can add organization members" ON organization_members;

CREATE POLICY "Admins can add organization members"
ON organization_members
FOR INSERT
TO authenticated
WITH CHECK (
  -- Option 1 : Admin global
  EXISTS (
    SELECT 1 FROM user_profiles up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : Admin de cette organisation
  EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.organization_id = organization_members.organization_id
    AND om.user_id = auth.uid()
    AND om.role IN ('admin', 'creator')
  )
);

-- =========================================
-- BONUS : Politique pour la suppression de membres
-- =========================================

-- ✅ Permettre aux admins de retirer des membres (sauf le creator)
DROP POLICY IF EXISTS "Admins can remove organization members" ON organization_members;

CREATE POLICY "Admins can remove organization members"
ON organization_members
FOR DELETE
TO authenticated
USING (
  -- Ne peut PAS supprimer le creator
  role != 'creator'
  AND
  (
    -- Option 1 : Admin global
    EXISTS (
      SELECT 1 FROM user_profiles up
      WHERE up.id = auth.uid()
      AND up.role IN ('admin', 'creator')
    )
    OR
    -- Option 2 : Admin de cette organisation
    EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
      AND om.role IN ('admin', 'creator')
    )
  )
);

-- 🔍 4. Vérification finale : Voir toutes les nouvelles politiques
SELECT 
  policyname,
  cmd,
  CASE 
    WHEN cmd = 'UPDATE' THEN '✏️ Modifier'
    WHEN cmd = 'INSERT' THEN '➕ Ajouter'
    WHEN cmd = 'DELETE' THEN '🗑️ Supprimer'
    ELSE cmd
  END as action
FROM pg_policies
WHERE tablename = 'organization_members'
AND policyname LIKE 'Admins can%'
ORDER BY cmd, policyname;

-- ✅ Vous devriez voir 3 politiques :
-- 1. "Admins can add organization members" (INSERT)
-- 2. "Admins can remove organization members" (DELETE)
-- 3. "Admins can update organization member roles" (UPDATE)
