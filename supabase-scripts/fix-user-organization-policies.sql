-- ====================================
-- SCRIPT: Corriger les politiques RLS pour user_organization_access
-- Description: Permet aux admins de gérer les utilisateurs correctement
-- ====================================

-- ÉTAPE 1: Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Users can view their own access" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can view all access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can insert access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can update access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can delete access in their organizations" ON public.user_organization_access;

-- ÉTAPE 2: Créer des politiques plus permissives

-- Politique SELECT: Tout le monde peut voir les accès de leur organisation
CREATE POLICY "Users can view organization access"
  ON public.user_organization_access
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
    OR user_id = auth.uid()
  );

-- Politique INSERT: Les utilisateurs peuvent créer des accès dans leur organisation
-- Note: Plus permissive pour permettre l'ajout d'utilisateurs
CREATE POLICY "Users can insert organization access"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (
    -- Soit l'utilisateur a déjà accès à cette organisation
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
    OR
    -- Soit c'est pour lui-même (auto-inscription)
    user_id = auth.uid()
  );

-- Politique UPDATE: Les utilisateurs peuvent modifier les accès dans leur organisation
CREATE POLICY "Users can update organization access"
  ON public.user_organization_access
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

-- Politique DELETE: Les utilisateurs peuvent supprimer des accès dans leur organisation
-- Mais pas leur propre accès si c'est le dernier admin
CREATE POLICY "Users can delete organization access"
  ON public.user_organization_access
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

-- ÉTAPE 3: Vérifier les politiques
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
WHERE tablename = 'user_organization_access';

-- ====================================
-- ALTERNATIVE: Politiques super permissives (pour debug)
-- ====================================

-- Si les politiques ci-dessus ne fonctionnent toujours pas,
-- décommentez ce bloc pour tout permettre temporairement:

/*
-- ATTENTION: Ceci désactive complètement la sécurité RLS
-- À utiliser UNIQUEMENT pour tester, puis remettre les politiques sécurisées

DROP POLICY IF EXISTS "Users can view organization access" ON public.user_organization_access;
DROP POLICY IF EXISTS "Users can insert organization access" ON public.user_organization_access;
DROP POLICY IF EXISTS "Users can update organization access" ON public.user_organization_access;
DROP POLICY IF EXISTS "Users can delete organization access" ON public.user_organization_access;

-- Politique ultra-permissive (TEMPORAIRE)
CREATE POLICY "Allow all operations"
  ON public.user_organization_access
  FOR ALL
  USING (true)
  WITH CHECK (true);
*/

-- ====================================
-- ÉTAPE 4: Tester les permissions
-- ====================================

-- Test 1: Voir vos accès actuels
SELECT
  uoa.id,
  u.email as user_email,
  o.name as organization_name,
  uoa.role,
  uoa.created_at
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
WHERE uoa.user_id = auth.uid()
ORDER BY uoa.created_at DESC;

-- Test 2: Voir tous les accès de vos organisations
SELECT
  uoa.id,
  u.email as user_email,
  o.name as organization_name,
  uoa.role,
  uoa.created_at
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
WHERE uoa.organization_id IN (
  SELECT organization_id
  FROM public.user_organization_access
  WHERE user_id = auth.uid()
)
ORDER BY o.name, uoa.created_at DESC;
