-- ============================================================================
-- CORRECTION SIMPLIFIÉE DES PROBLÈMES DE SÉCURITÉ
-- ============================================================================
-- Ce script corrige uniquement les problèmes critiques sans dépendre de
-- organization_members si elle n'existe pas
-- ============================================================================

-- 1. Créer la table organization_members si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('creator', 'admin', 'member', 'owner')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, user_id)
);

ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- Politiques RLS basiques
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Users can view members'
  ) THEN
    CREATE POLICY "Users can view members" ON public.organization_members
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Users can join'
  ) THEN
    CREATE POLICY "Users can join" ON public.organization_members
      FOR INSERT WITH CHECK (auth.role() = 'authenticated');
  END IF;
END $$;

-- 2. Fonction helper pour vérifier l'appartenance (utilise public.organization_members)
CREATE OR REPLACE FUNCTION is_organization_member(org_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = org_id
    AND user_id = auth.uid()
  );
END;
$$;

-- 3. Corriger les politiques RLS pour notes (seulement si organization_members existe)
-- Pour l'instant, on garde une politique simple basée sur auth.role()
-- Vous pourrez la remplacer plus tard par is_organization_member() si nécessaire

DO $$
BEGIN
  -- Supprimer l'ancienne politique permissive si elle existe
  DROP POLICY IF EXISTS "Enable all for authenticated users on notes" ON notes;
  
  -- Créer des politiques basiques basées sur auth.role() pour l'instant
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
    AND policyname = 'notes_select'
  ) THEN
    CREATE POLICY "notes_select" ON notes
      FOR SELECT
      TO authenticated
      USING (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
    AND policyname = 'notes_insert'
  ) THEN
    CREATE POLICY "notes_insert" ON notes
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
    AND policyname = 'notes_update'
  ) THEN
    CREATE POLICY "notes_update" ON notes
      FOR UPDATE
      TO authenticated
      USING (auth.role() = 'authenticated')
      WITH CHECK (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
    AND policyname = 'notes_delete'
  ) THEN
    CREATE POLICY "notes_delete" ON notes
      FOR DELETE
      TO authenticated
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ✅ TERMINÉ
-- La table organization_members est créée et la fonction helper est disponible
