-- =========================================
-- FIX : Permettre de voir les organisations
-- Date : 11 Janvier 2026
-- =========================================

-- 🔍 Vérifier les policies existantes sur organizations
SELECT 
  '📋 Policies actuelles sur organizations' as info,
  policyname,
  cmd,
  CASE 
    WHEN length(qual) > 100 THEN left(qual, 100) || '...'
    ELSE qual
  END as condition
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd, policyname;

-- 🔍 Vérifier si RLS est activé
SELECT 
  '🔒 État RLS organizations' as info,
  relname as table_name,
  relrowsecurity as rls_enabled
FROM pg_class
WHERE relname = 'organizations';

-- 🗑️ Supprimer les anciennes policies SELECT si elles existent
DROP POLICY IF EXISTS "Allow view organizations" ON organizations;
DROP POLICY IF EXISTS "organizations_select" ON organizations;
DROP POLICY IF EXISTS "org_select" ON organizations;

DO $$ BEGIN
  RAISE NOTICE '🗑️ Anciennes policies SELECT supprimées';
END $$;

-- ✅ Créer une policy SELECT permissive pour les organisations
CREATE POLICY "organizations_select"
ON organizations
FOR SELECT
TO authenticated
USING (
  -- Tout le monde peut voir toutes les organisations
  -- (vous pouvez restreindre si besoin)
  true
  -- OU pour restreindre aux membres uniquement :
  -- EXISTS (
  --   SELECT 1 FROM organization_members
  --   WHERE organization_members.organization_id = organizations.id
  --   AND organization_members.user_id = auth.uid()
  -- )
  -- OR EXISTS (
  --   SELECT 1 FROM user_profiles
  --   WHERE user_profiles.id = auth.uid()
  --   AND user_profiles.role IN ('admin', 'creator')
  -- )
);

DO $$ BEGIN
  RAISE NOTICE '✅ Policy SELECT créée pour organizations';
END $$;

-- ✅ Créer une policy INSERT (admins uniquement)
DROP POLICY IF EXISTS "organizations_insert" ON organizations;

CREATE POLICY "organizations_insert"
ON organizations
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '✅ Policy INSERT créée pour organizations';
END $$;

-- ✅ Créer une policy UPDATE (admins uniquement)
DROP POLICY IF EXISTS "organizations_update" ON organizations;

CREATE POLICY "organizations_update"
ON organizations
FOR UPDATE
TO authenticated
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

DO $$ BEGIN
  RAISE NOTICE '✅ Policy UPDATE créée pour organizations';
END $$;

-- ✅ Créer une policy DELETE (admins uniquement)
DROP POLICY IF EXISTS "organizations_delete" ON organizations;

CREATE POLICY "organizations_delete"
ON organizations
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_profiles.id = auth.uid()
    AND user_profiles.role IN ('admin', 'creator')
  )
);

DO $$ BEGIN
  RAISE NOTICE '✅ Policy DELETE créée pour organizations';
END $$;

-- S'assurer que RLS est activé
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '🔒 RLS activé sur organizations';
END $$;

-- Vérification finale
SELECT 
  '📋 POLICIES FINALES organizations' as verification,
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd, policyname;

-- Test de lecture
DO $$
DECLARE
  org_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  RAISE NOTICE '✅ Test SELECT : % organisations visibles', org_count;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ Erreur SELECT : %', SQLERRM;
END $$;

SELECT 
  '✅ RLS organizations configuré !' as status,
  'Tous les utilisateurs authentifiés peuvent maintenant voir les organisations' as details;
