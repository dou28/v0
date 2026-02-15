-- =========================================
-- FIX URGENCE - Récursion infinie (v2)
-- Date : 11 Janvier 2026
-- Suppression FORCÉE de toutes les policies
-- =========================================

-- 🗑️ SUPPRIMER **TOUTES** LES POLITIQUES SELECT EXISTANTES
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  -- Boucler sur toutes les policies SELECT de organization_members
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE tablename = 'organization_members' 
    AND cmd = 'SELECT'
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || policy_record.policyname || '" ON organization_members';
    RAISE NOTICE '🗑️ Supprimée: %', policy_record.policyname;
  END LOOP;
END $$;

-- ✅ CRÉER UNE SEULE POLITIQUE SIMPLE (sans récursion)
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

-- 🔍 Vérifier le résultat
SELECT 
  policyname, 
  cmd,
  CASE 
    WHEN length(qual) > 100 THEN left(qual, 100) || '...'
    ELSE qual
  END as policy_condition
FROM pg_policies
WHERE tablename = 'organization_members' 
AND cmd = 'SELECT';

-- ✅ Vous devriez voir SEULEMENT :
-- "Allow view organization members" (SELECT)
