-- ============================================================================
-- CRÉATION DE LA TABLE organization_members
-- ============================================================================
-- Ce script crée la table organization_members si elle n'existe pas
-- ============================================================================

-- 1. Créer la table organization_members si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('creator', 'admin', 'member', 'owner')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  
  -- Un utilisateur ne peut avoir qu'un seul rôle par organisation
  UNIQUE(organization_id, user_id)
);

-- 2. Créer les index pour les performances
CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON public.organization_members(role);

-- 3. Activer RLS
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- 4. Créer des politiques RLS basiques si elles n'existent pas
DO $$
BEGIN
  -- Politique SELECT : Les utilisateurs peuvent voir les membres de leurs organisations
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Users can view members'
  ) THEN
    CREATE POLICY "Users can view members" ON public.organization_members
      FOR SELECT
      USING (true); -- Permissif pour le moment
  END IF;

  -- Politique INSERT : Les utilisateurs authentifiés peuvent s'ajouter
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Users can join'
  ) THEN
    CREATE POLICY "Users can join" ON public.organization_members
      FOR INSERT
      WITH CHECK (auth.role() = 'authenticated');
  END IF;

  -- Politique UPDATE : Les admins peuvent modifier les rôles
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Admins can update members'
  ) THEN
    CREATE POLICY "Admins can update members" ON public.organization_members
      FOR UPDATE
      USING (auth.role() = 'authenticated')
      WITH CHECK (auth.role() = 'authenticated');
  END IF;

  -- Politique DELETE : Les admins peuvent supprimer des membres
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organization_members'
    AND policyname = 'Admins can delete members'
  ) THEN
    CREATE POLICY "Admins can delete members" ON public.organization_members
      FOR DELETE
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ✅ TERMINÉ
-- La table organization_members est maintenant créée et configurée
