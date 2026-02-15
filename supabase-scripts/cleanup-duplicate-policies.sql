-- =========================================
-- NETTOYAGE - Supprimer les anciennes politiques en double
-- Date : 11 Janvier 2026
-- =========================================

-- 🗑️ Supprimer les ANCIENNES politiques
DROP POLICY IF EXISTS "Admins can remove members" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;

-- ✅ Vérifier qu'il ne reste que les nouvelles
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

-- ✅ Vous devriez maintenant voir SEULEMENT 3 politiques :
-- 1. "Admins can add organization members" (INSERT)
-- 2. "Admins can remove organization members" (DELETE)
-- 3. "Admins can update organization member roles" (UPDATE)
