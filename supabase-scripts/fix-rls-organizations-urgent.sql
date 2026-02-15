-- ============================================================================
-- 🔧 CORRECTION URGENTE : RLS pour organizations et organization_members
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script corrige les politiques RLS pour permettre le chargement des organisations
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION URGENTE : RLS Organizations';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 1. CORRIGER LES POLITIQUES RLS POUR organization_members
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Étape 1 : Correction des politiques organization_members...';
  RAISE NOTICE '';
END $$;

-- Supprimer toutes les politiques existantes pour organization_members
DO $$
DECLARE
  policy_name TEXT;
BEGIN
  FOR policy_name IN
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'organization_members'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.organization_members', policy_name);
    RAISE NOTICE '   ✅ Supprimé: %', policy_name;
  END LOOP;
END $$;

-- Créer les nouvelles politiques optimisées pour organization_members
CREATE POLICY "org_members_select" ON public.organization_members
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "org_members_insert" ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "org_members_update" ON public.organization_members
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "org_members_delete" ON public.organization_members
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

DO $$ BEGIN
  RAISE NOTICE '   ✅ Politiques organization_members créées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 2. CORRIGER LES POLITIQUES RLS POUR organizations
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Étape 2 : Correction des politiques organizations...';
  RAISE NOTICE '';
END $$;

-- Supprimer toutes les politiques existantes pour organizations
DO $$
DECLARE
  policy_name TEXT;
BEGIN
  FOR policy_name IN
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'organizations'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.organizations', policy_name);
    RAISE NOTICE '   ✅ Supprimé: %', policy_name;
  END LOOP;
END $$;

-- Créer les nouvelles politiques optimisées pour organizations
-- IMPORTANT : Ces politiques doivent fonctionner avec les requêtes JOIN

-- Les utilisateurs peuvent voir les organisations dont ils sont membres
CREATE POLICY "Users can view organizations they are members of" ON public.organizations
  FOR SELECT TO authenticated
  USING (
    id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = (select auth.uid())
    )
  );

-- Les utilisateurs authentifiés peuvent créer des organisations
CREATE POLICY "Users can create organizations" ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL AND created_by = (select auth.uid()));

-- Les utilisateurs peuvent mettre à jour leurs organisations (s'ils sont admin/creator)
CREATE POLICY "Users can update their organizations" ON public.organizations
  FOR UPDATE TO authenticated
  USING (
    id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = (select auth.uid()) 
        AND role IN ('admin', 'creator', 'owner')
    )
  )
  WITH CHECK (
    id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = (select auth.uid()) 
        AND role IN ('admin', 'creator', 'owner')
    )
  );

-- Les admins peuvent gérer toutes les organisations (pour les super admins)
CREATE POLICY "Admins can manage all organizations" ON public.organizations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM user_profiles 
      WHERE id = (select auth.uid()) 
        AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM user_profiles 
      WHERE id = (select auth.uid()) 
        AND role = 'admin'
    )
  );

DO $$ BEGIN
  RAISE NOTICE '   ✅ Politiques organizations créées';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- 3. VÉRIFIER QUE RLS EST ACTIVÉ
-- ============================================================================

DO $$
BEGIN
  -- Vérifier organization_members
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_tables 
    WHERE schemaname = 'public' 
      AND tablename = 'organization_members'
      AND rowsecurity = true
  ) THEN
    ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE '   ✅ RLS activé pour organization_members';
  END IF;
  
  -- Vérifier organizations
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_tables 
    WHERE schemaname = 'public' 
      AND tablename = 'organizations'
      AND rowsecurity = true
  ) THEN
    ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE '   ✅ RLS activé pour organizations';
  END IF;
END $$;

-- ============================================================================
-- RÉSUMÉ FINAL
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ organization_members : 4 politiques optimisées';
  RAISE NOTICE '   ✅ organizations : 4 politiques optimisées';
  RAISE NOTICE '   ✅ Toutes les politiques utilisent (select auth.uid())';
  RAISE NOTICE '';
  RAISE NOTICE '📋 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Testez le chargement des organisations dans l''application';
  RAISE NOTICE '   2. Vérifiez que les requêtes JOIN fonctionnent';
  RAISE NOTICE '   3. Si des erreurs persistent, vérifiez les logs Supabase';
  RAISE NOTICE '';
END $$;
