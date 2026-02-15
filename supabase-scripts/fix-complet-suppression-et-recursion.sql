-- =========================================
-- FIX COMPLET - Suppression + Récursion
-- Date : 11 Janvier 2026
-- =========================================

-- ╔═══════════════════════════════════════╗
-- ║   PARTIE 1 : FIX RÉCURSION           ║
-- ╚═══════════════════════════════════════╝

-- 🗑️ SUPPRIMER **TOUTES** LES POLITIQUES SELECT sur organization_members
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  RAISE NOTICE '🔍 Suppression des policies SELECT existantes...';
  
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE tablename = 'organization_members' 
    AND cmd = 'SELECT'
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || policy_record.policyname || '" ON organization_members';
    RAISE NOTICE '🗑️ Supprimée: %', policy_record.policyname;
  END LOOP;
  
  RAISE NOTICE '✅ Toutes les policies SELECT supprimées';
END $$;

-- ✅ CRÉER UNE SEULE POLITIQUE SELECT SIMPLE (SANS RÉCURSION)
CREATE POLICY "Allow view organization members simple"
ON organization_members
FOR SELECT
TO authenticated
USING (
  -- Option 1 : Admin global (vérifie dans user_profiles UNIQUEMENT)
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR
  -- Option 2 : Ses propres memberships (condition directe, pas de sous-requête)
  user_id = auth.uid()
);

DO $$ BEGIN
  RAISE NOTICE '✅ Nouvelle policy SELECT créée sans récursion';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   PARTIE 2 : PERMETTRE SUPPRESSION   ║
-- ╚═══════════════════════════════════════╝

-- 🗑️ Policy DELETE pour user_profiles
DROP POLICY IF EXISTS "Admins can delete user profiles" ON user_profiles;

CREATE POLICY "Admins can delete user profiles"
ON user_profiles
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles AS up
    WHERE up.id = auth.uid()
    AND up.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '✅ Policy DELETE créée pour user_profiles';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   PARTIE 3 : CASCADE DELETE          ║
-- ╚═══════════════════════════════════════╝

-- S'assurer que les memberships sont supprimés automatiquement
ALTER TABLE organization_members 
DROP CONSTRAINT IF EXISTS organization_members_user_id_fkey;

ALTER TABLE organization_members
ADD CONSTRAINT organization_members_user_id_fkey
FOREIGN KEY (user_id)
REFERENCES user_profiles(id)
ON DELETE CASCADE;

DO $$ BEGIN
  RAISE NOTICE '✅ CASCADE DELETE configuré sur organization_members';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   PARTIE 4 : FONCTION SUPPRESSION    ║
-- ╚═══════════════════════════════════════╝

-- Créer une fonction pour supprimer complètement un utilisateur
-- (profile + auth account)
CREATE OR REPLACE FUNCTION delete_user_completely(target_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER -- Exécute avec les droits du propriétaire
AS $$
DECLARE
  result JSON;
BEGIN
  -- Vérifier que l'appelant est admin
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'creator')
  ) THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Seuls les admins peuvent supprimer des utilisateurs'
    );
  END IF;

  -- Supprimer le profil (les memberships seront supprimés par CASCADE)
  DELETE FROM user_profiles WHERE id = target_user_id;
  
  -- Supprimer le compte auth (nécessite SECURITY DEFINER)
  DELETE FROM auth.users WHERE id = target_user_id;
  
  RETURN json_build_object(
    'success', true,
    'message', 'Utilisateur complètement supprimé'
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '✅ Fonction delete_user_completely créée';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   VÉRIFICATIONS FINALES              ║
-- ╚═══════════════════════════════════════╝

-- Lister toutes les policies sur organization_members
SELECT 
  '📋 Policies organization_members' as info,
  policyname, 
  cmd,
  CASE 
    WHEN length(qual) > 80 THEN left(qual, 80) || '...'
    ELSE qual
  END as condition
FROM pg_policies
WHERE tablename = 'organization_members'
ORDER BY cmd, policyname;

-- Lister les policies DELETE sur user_profiles
SELECT 
  '📋 Policies DELETE user_profiles' as info,
  policyname,
  CASE 
    WHEN length(qual) > 80 THEN left(qual, 80) || '...'
    ELSE qual
  END as condition
FROM pg_policies
WHERE tablename = 'user_profiles'
AND cmd = 'DELETE';

-- Vérifier la contrainte CASCADE
SELECT
  '📋 Foreign Keys organization_members' as info,
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'organization_members'::regclass
AND contype = 'f';

-- Message final
SELECT '✅ Configuration terminée !' as status,
       'Récursion corrigée + Suppression activée + CASCADE configuré' as details;
