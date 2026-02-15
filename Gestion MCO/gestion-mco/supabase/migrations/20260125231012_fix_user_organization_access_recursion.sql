-- ============================================================================
-- CORRECTION URGENTE : Récursion infinie dans user_organization_access
-- Description: Les politiques RLS se référencent elles-mêmes, causant une récursion infinie
-- ============================================================================

-- ÉTAPE 1: Supprimer TOUTES les politiques existantes
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'user_organization_access'
    ) LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_organization_access', r.policyname);
    END LOOP;
END $$;

-- ÉTAPE 2: Supprimer toutes les variantes de la fonction si elle existe
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT proname, oidvectortypes(proargtypes) as argtypes
        FROM pg_proc
        WHERE pronamespace = 'public'::regnamespace
        AND proname = 'get_user_organizations'
    ) LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS public.%I(%s)', r.proname, r.argtypes);
    END LOOP;
END $$;

-- ÉTAPE 3: Créer une fonction SECURITY DEFINER pour éviter la récursion
-- Cette fonction peut lire user_organization_access sans passer par RLS
CREATE FUNCTION public.get_user_organizations(p_user_id uuid)
RETURNS TABLE(organization_id uuid) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT uoa.organization_id
  FROM public.user_organization_access uoa
  WHERE uoa.user_id = p_user_id;
END;
$$;

-- ÉTAPE 4: Créer des politiques RLS NON-RÉCURSIVES

-- Politique SELECT: Les utilisateurs peuvent voir leurs propres accès
CREATE POLICY "users_view_own_access"
  ON public.user_organization_access
  FOR SELECT
  USING (user_id = auth.uid());

-- Politique SELECT: Les utilisateurs peuvent voir les accès de leurs organisations
-- Utilise la fonction SECURITY DEFINER pour éviter la récursion
CREATE POLICY "users_view_organization_access"
  ON public.user_organization_access
  FOR SELECT
  USING (
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
  );

-- Politique INSERT: Les utilisateurs peuvent créer des accès pour eux-mêmes
CREATE POLICY "users_insert_own_access"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Politique INSERT: Les admins peuvent créer des accès dans leurs organisations
-- Utilise la fonction pour éviter la récursion
CREATE POLICY "admins_insert_organization_access"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    AND EXISTS (
      SELECT 1
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
      AND organization_id = user_organization_access.organization_id
      AND role = 'admin'
    )
  );

-- Politique UPDATE: Les utilisateurs peuvent modifier leurs propres accès
CREATE POLICY "users_update_own_access"
  ON public.user_organization_access
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Politique UPDATE: Les admins peuvent modifier les accès dans leurs organisations
CREATE POLICY "admins_update_organization_access"
  ON public.user_organization_access
  FOR UPDATE
  USING (
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    AND EXISTS (
      SELECT 1
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
      AND organization_id = user_organization_access.organization_id
      AND role = 'admin'
    )
  );

-- Politique DELETE: Les utilisateurs peuvent supprimer leurs propres accès
CREATE POLICY "users_delete_own_access"
  ON public.user_organization_access
  FOR DELETE
  USING (user_id = auth.uid());

-- Politique DELETE: Les admins peuvent supprimer les accès dans leurs organisations
CREATE POLICY "admins_delete_organization_access"
  ON public.user_organization_access
  FOR DELETE
  USING (
    organization_id = ANY(
      ARRAY(SELECT get_user_organizations(auth.uid()))
    )
    AND EXISTS (
      SELECT 1
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
      AND organization_id = user_organization_access.organization_id
      AND role = 'admin'
    )
  );
