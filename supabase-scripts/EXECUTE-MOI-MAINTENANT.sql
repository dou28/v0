-- =========================================
-- 🚀 SCRIPT COMPLET - TOUT EN UN
-- Exécutez ce fichier pour TOUT configurer
-- Date : 11 Janvier 2026
-- =========================================

-- ╔═══════════════════════════════════════╗
-- ║   0. ACTIVER EXTENSION PGCRYPTO      ║
-- ╚═══════════════════════════════════════╝

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  RAISE NOTICE '🔐 Extension pgcrypto activée';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   1. DÉSACTIVER RLS                  ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '🔓 RLS désactivé sur organization_members';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   2. SUPPRIMER TOUTES POLICIES       ║
-- ╚═══════════════════════════════════════╝

DO $$
DECLARE
  policy_record RECORD;
  policy_count INTEGER := 0;
BEGIN
  RAISE NOTICE '🗑️ Suppression de toutes les policies organization_members...';
  
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE tablename = 'organization_members'
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || policy_record.policyname || '" ON organization_members';
    policy_count := policy_count + 1;
    RAISE NOTICE '   🗑️ %', policy_record.policyname;
  END LOOP;
  
  RAISE NOTICE '✅ % policies supprimées', policy_count;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   3. RECRÉER POLICIES PROPRES        ║
-- ╚═══════════════════════════════════════╝

-- SELECT
CREATE POLICY "org_members_select"
ON organization_members FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
  OR user_id = auth.uid()
);

-- INSERT
CREATE POLICY "org_members_insert"
ON organization_members FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- UPDATE
CREATE POLICY "org_members_update"
ON organization_members FOR UPDATE TO authenticated
USING (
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

-- DELETE
CREATE POLICY "org_members_delete"
ON organization_members FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '✅ 4 policies créées (SELECT, INSERT, UPDATE, DELETE)';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   4. RÉACTIVER RLS                   ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '🔒 RLS réactivé';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   5. POLICY DELETE USER_PROFILES     ║
-- ╚═══════════════════════════════════════╝

DROP POLICY IF EXISTS "Admins can delete user profiles" ON user_profiles;
DROP POLICY IF EXISTS "user_profiles_delete" ON user_profiles;

CREATE POLICY "user_profiles_delete"
ON user_profiles FOR DELETE TO authenticated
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

-- ╔═══════════════════════════════════════╗
-- ║   6. CASCADE DELETE                  ║
-- ╚═══════════════════════════════════════╝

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
-- ║   7. FONCTION SUPPRESSION COMPLÈTE   ║
-- ╚═══════════════════════════════════════╝

DROP FUNCTION IF EXISTS delete_user_completely(UUID);

CREATE OR REPLACE FUNCTION delete_user_completely(target_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'creator')
  ) THEN
    RETURN json_build_object('success', false, 'error', 'Admin uniquement');
  END IF;

  DELETE FROM user_profiles WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;
  
  RETURN json_build_object('success', true, 'message', 'Utilisateur supprimé');
  
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '✅ Fonction delete_user_completely créée';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   8. FONCTION CRÉATION ADMIN         ║
-- ╚═══════════════════════════════════════╝

DROP FUNCTION IF EXISTS admin_create_user(TEXT, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION admin_create_user(
  user_email TEXT,
  user_password TEXT,
  user_name TEXT,
  user_role TEXT DEFAULT 'user'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_user_id UUID;
  encrypted_password TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid()
    AND role IN ('admin', 'creator')
  ) THEN
    RETURN json_build_object('success', false, 'error', 'Admin uniquement');
  END IF;

  new_user_id := gen_random_uuid();
  encrypted_password := crypt(user_password, gen_salt('bf'));

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    is_super_admin, role, aud, confirmation_token
  ) VALUES (
    new_user_id, '00000000-0000-0000-0000-000000000000', user_email,
    encrypted_password, NOW(), NOW(), NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    json_build_object('name', user_name, 'role', user_role)::jsonb,
    false, 'authenticated', 'authenticated', ''
  );

  INSERT INTO user_profiles (id, email, name, role, created_at)
  VALUES (new_user_id, user_email, user_name, user_role, NOW());

  INSERT INTO auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (
    gen_random_uuid(), new_user_id,
    json_build_object('sub', new_user_id::text, 'email', user_email)::jsonb,
    'email', NOW(), NOW(), NOW()
  );

  RETURN json_build_object('success', true, 'user_id', new_user_id, 'message', 'Créé avec email confirmé');

EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '✅ Fonction admin_create_user créée';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   9. FIX POLICIES ORGANIZATIONS      ║
-- ╚═══════════════════════════════════════╝

-- Supprimer anciennes policies
DROP POLICY IF EXISTS "Allow view organizations" ON organizations;
DROP POLICY IF EXISTS "organizations_select" ON organizations;

-- Créer policy SELECT (tous peuvent voir toutes les orgs)
CREATE POLICY "organizations_select"
ON organizations FOR SELECT TO authenticated
USING (true);

-- Créer policy INSERT (admins uniquement)
DROP POLICY IF EXISTS "organizations_insert" ON organizations;
CREATE POLICY "organizations_insert"
ON organizations FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- Créer policy UPDATE (admins uniquement)
DROP POLICY IF EXISTS "organizations_update" ON organizations;
CREATE POLICY "organizations_update"
ON organizations FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

-- Créer policy DELETE (admins uniquement)
DROP POLICY IF EXISTS "organizations_delete" ON organizations;
CREATE POLICY "organizations_delete"
ON organizations FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '✅ Policies organizations créées (tout le monde peut voir)';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   10. VÉRIFICATIONS FINALES          ║
-- ╚═══════════════════════════════════════╝

-- Lister les policies
SELECT 
  '📋 POLICIES organization_members' as verification,
  policyname, cmd
FROM pg_policies
WHERE tablename = 'organization_members'
ORDER BY cmd, policyname;

-- Lister les fonctions
SELECT 
  '🔧 FONCTIONS ADMIN' as verification,
  proname as function_name,
  prosecdef as security_definer
FROM pg_proc
WHERE proname IN ('admin_create_user', 'delete_user_completely')
ORDER BY proname;

-- Test récursion
DO $$
BEGIN
  RAISE NOTICE '🧪 Test récursion...';
  PERFORM * FROM organization_members LIMIT 1;
  RAISE NOTICE '✅ Pas de récursion détectée !';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ ERREUR: %', SQLERRM;
END $$;

-- Test organisations visibles
DO $$
DECLARE
  org_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  RAISE NOTICE '✅ % organisations visibles', org_count;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ Erreur lecture organizations : %', SQLERRM;
END $$;

-- Lister les organisations
SELECT 
  '🏢 ORGANISATIONS DISPONIBLES' as verification,
  name,
  created_at
FROM organizations
ORDER BY name;

-- Message final
SELECT 
  '✅ TOUT EST CONFIGURÉ !' as status,
  'Récursion + Suppression + Création + Organizations visibles' as details;
