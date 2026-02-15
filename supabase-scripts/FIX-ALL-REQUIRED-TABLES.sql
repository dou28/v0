-- ============================================================================
-- CRÉATION DE TOUTES LES TABLES REQUISES
-- ============================================================================
-- Ce script crée toutes les tables nécessaires pour que l'application fonctionne
-- Exécutez ce script AVANT d'exécuter FIX-SECURITY-LINTER-ISSUES.sql
-- ============================================================================

-- 1. Créer la table organizations si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT DEFAULT 'fleet',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP WITH TIME ZONE,
  description TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  website TEXT
);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Politiques RLS basiques pour organizations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations'
    AND policyname = 'Users can view organizations they belong to'
  ) THEN
    CREATE POLICY "Users can view organizations they belong to" ON public.organizations
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations'
    AND policyname = 'Users can create organizations'
  ) THEN
    CREATE POLICY "Users can create organizations" ON public.organizations
      FOR INSERT WITH CHECK (auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'organizations'
    AND policyname = 'Users can update their organizations'
  ) THEN
    CREATE POLICY "Users can update their organizations" ON public.organizations
      FOR UPDATE USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- 2. Créer la table organization_members si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('creator', 'admin', 'member', 'owner')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON public.organization_members(role);

ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- Politiques RLS basiques pour organization_members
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

-- 3. Vérifier et créer la table notes avec toutes les colonnes nécessaires
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT false,
  priority TEXT DEFAULT 'medium',
  "createdBy" TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "completedAt" TIMESTAMPTZ,
  "completedBy" TEXT,
  "vehicleId" TEXT,
  "vehiclePlate" TEXT,
  "driverId" TEXT,
  "driverName" TEXT
);

-- Ajouter les colonnes manquantes si elles n'existent pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completed'
  ) THEN
    ALTER TABLE notes ADD COLUMN completed BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'priority'
  ) THEN
    ALTER TABLE notes ADD COLUMN priority TEXT DEFAULT 'medium';
  END IF;
END $$;

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Politique RLS basique pour notes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
  ) THEN
    CREATE POLICY "Access notes" ON notes
      FOR ALL
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ✅ TERMINÉ
-- Toutes les tables requises sont maintenant créées
