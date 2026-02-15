-- =========================================
-- FIX RADICAL - Suppression TOTALE + Recréation
-- Date : 11 Janvier 2026
-- =========================================

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 1 : DÉSACTIVER RLS           ║
-- ╚═══════════════════════════════════════╝

DO $$ BEGIN
  RAISE NOTICE '🔓 Désactivation temporaire de RLS...';
END $$;

ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 2 : SUPPRIMER TOUTES POLICIES║
-- ╚═══════════════════════════════════════╝

DO $$
DECLARE
  policy_record RECORD;
  policy_count INTEGER := 0;
BEGIN
  RAISE NOTICE '🗑️ Suppression de TOUTES les policies organization_members...';
  
  -- Boucler sur TOUTES les policies (pas seulement SELECT)
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE tablename = 'organization_members'
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || policy_record.policyname || '" ON organization_members';
    policy_count := policy_count + 1;
    RAISE NOTICE '   🗑️ Supprimée: %', policy_record.policyname;
  END LOOP;
  
  RAISE NOTICE '✅ % policies supprimées au total', policy_count;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 3 : RECRÉER POLICIES PROPRES ║
-- ╚═══════════════════════════════════════╝

DO $$ BEGIN
  RAISE NOTICE '🔨 Création de nouvelles policies...';
END $$;

-- ✅ POLICY SELECT (SANS RÉCURSION)
CREATE POLICY "org_members_select"
ON organization_members
FOR SELECT
TO authenticated
USING (
  -- Condition 1 : C'est un admin (vérifie UNIQUEMENT dans user_profiles)
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR
  -- Condition 2 : C'est ses propres memberships (sans sous-requête)
  user_id = auth.uid()
);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Policy SELECT créée';
END $$;

-- ✅ POLICY INSERT
CREATE POLICY "org_members_insert"
ON organization_members
FOR INSERT
TO authenticated
WITH CHECK (
  -- Seuls les admins peuvent ajouter des membres
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Policy INSERT créée';
END $$;

-- ✅ POLICY UPDATE
CREATE POLICY "org_members_update"
ON organization_members
FOR UPDATE
TO authenticated
USING (
  -- Seuls les admins peuvent modifier
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Policy UPDATE créée';
END $$;

-- ✅ POLICY DELETE
CREATE POLICY "org_members_delete"
ON organization_members
FOR DELETE
TO authenticated
USING (
  -- Seuls les admins peuvent supprimer
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Policy DELETE créée';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 4 : RÉACTIVER RLS            ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '🔒 RLS réactivé';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 5 : CONFIGURATION DELETE     ║
-- ╚═══════════════════════════════════════╝

-- Policy DELETE pour user_profiles (pour la suppression d'utilisateurs)
DROP POLICY IF EXISTS "Admins can delete user profiles" ON user_profiles;

CREATE POLICY "user_profiles_delete"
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
  RAISE NOTICE '✅ Policy DELETE user_profiles créée';
END $$;

-- CASCADE DELETE
ALTER TABLE organization_members 
DROP CONSTRAINT IF EXISTS organization_members_user_id_fkey;

ALTER TABLE organization_members
ADD CONSTRAINT organization_members_user_id_fkey
FOREIGN KEY (user_id)
REFERENCES user_profiles(id)
ON DELETE CASCADE;

DO $$ BEGIN
  RAISE NOTICE '✅ CASCADE DELETE configuré';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   ÉTAPE 6 : FONCTION SUPPRESSION     ║
-- ╚═══════════════════════════════════════╝

DROP FUNCTION IF EXISTS delete_user_completely(UUID);

CREATE OR REPLACE FUNCTION delete_user_completely(target_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  
  -- Supprimer le compte auth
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

-- Lister les policies
SELECT 
  '📋 POLICIES FINALES' as verification,
  policyname, 
  cmd
FROM pg_policies
WHERE tablename = 'organization_members'
ORDER BY cmd, policyname;

-- Test de récursion
DO $$
BEGIN
  RAISE NOTICE '🧪 Test de récursion...';
  PERFORM * FROM organization_members LIMIT 1;
  RAISE NOTICE '✅ Pas de récursion détectée !';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ ERREUR: %', SQLERRM;
END $$;

-- Message final
SELECT 
  '✅ CONFIGURATION RADICALE TERMINÉE !' as status,
  'RLS désactivé → Tout supprimé → Recréé proprement → RLS réactivé' as details;
