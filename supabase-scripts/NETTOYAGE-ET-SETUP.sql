-- ====================================
-- SCRIPT: Nettoyage complet puis configuration
-- Description: Supprime tout et recrée proprement
-- ====================================

-- ================================================
-- ÉTAPE 1: NETTOYAGE COMPLET
-- ================================================

-- Supprimer toutes les politiques existantes pour user_organization_access
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_organization_access') LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.user_organization_access';
    END LOOP;
END $$;

-- Supprimer toutes les politiques existantes pour driver_assignments
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'driver_assignments') LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON public.driver_assignments';
    END LOOP;
END $$;

-- ================================================
-- ÉTAPE 2: CRÉER/RECRÉER LES TABLES
-- ================================================

-- Table user_organization_access
CREATE TABLE IF NOT EXISTS public.user_organization_access (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('admin', 'manager', 'user', 'viewer')) NOT NULL DEFAULT 'user',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, organization_id)
);

-- Index pour user_organization_access
CREATE INDEX IF NOT EXISTS idx_user_org_access_user ON public.user_organization_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_org ON public.user_organization_access(organization_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_role ON public.user_organization_access(role);

-- Activer RLS sur user_organization_access
ALTER TABLE public.user_organization_access ENABLE ROW LEVEL SECURITY;

-- Fonction updated_at pour user_organization_access
CREATE OR REPLACE FUNCTION update_user_org_access_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour user_organization_access
DROP TRIGGER IF EXISTS trigger_update_user_org_access_updated_at ON public.user_organization_access;
CREATE TRIGGER trigger_update_user_org_access_updated_at
  BEFORE UPDATE ON public.user_organization_access
  FOR EACH ROW
  EXECUTE FUNCTION update_user_org_access_updated_at();

-- Table driver_assignments
CREATE TABLE IF NOT EXISTS public.driver_assignments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_id uuid REFERENCES public.drivers(id) ON DELETE CASCADE,
  vehicle_immatriculation text,
  driver_name text,
  assignment_date timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  unassignment_date timestamp with time zone,
  status text CHECK (status IN ('assigned', 'unassigned')) NOT NULL DEFAULT 'assigned',
  notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour driver_assignments
CREATE INDEX IF NOT EXISTS idx_driver_assignments_vehicle ON public.driver_assignments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_driver ON public.driver_assignments(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_org ON public.driver_assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_status ON public.driver_assignments(status);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_dates ON public.driver_assignments(assignment_date, unassignment_date);

-- Activer RLS sur driver_assignments
ALTER TABLE public.driver_assignments ENABLE ROW LEVEL SECURITY;

-- Fonction updated_at pour driver_assignments
CREATE OR REPLACE FUNCTION update_driver_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour driver_assignments
DROP TRIGGER IF EXISTS trigger_update_driver_assignments_updated_at ON public.driver_assignments;
CREATE TRIGGER trigger_update_driver_assignments_updated_at
  BEFORE UPDATE ON public.driver_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_driver_assignments_updated_at();

-- ================================================
-- ÉTAPE 3: CRÉER LES POLITIQUES RLS
-- ================================================

-- Politiques pour user_organization_access
CREATE POLICY "view_org_access"
  ON public.user_organization_access
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    ) OR user_id = auth.uid()
  );

CREATE POLICY "insert_org_access"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    ) OR user_id = auth.uid()
  );

CREATE POLICY "update_org_access"
  ON public.user_organization_access
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "delete_org_access"
  ON public.user_organization_access
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

-- Politiques pour driver_assignments
CREATE POLICY "view_driver_assignments"
  ON public.driver_assignments
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "insert_driver_assignments"
  ON public.driver_assignments
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "update_driver_assignments"
  ON public.driver_assignments
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "delete_driver_assignments"
  ON public.driver_assignments
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM public.user_organization_access WHERE user_id = auth.uid()
    )
  );

-- ================================================
-- ÉTAPE 4: CRÉER LES ACCÈS INITIAUX
-- ================================================

DO $$
DECLARE
  first_user_id uuid;
  orgs_count integer;
  accesses_created integer;
BEGIN
  SELECT id INTO first_user_id FROM auth.users ORDER BY created_at ASC LIMIT 1;
  SELECT COUNT(*) INTO orgs_count FROM public.organizations;

  RAISE NOTICE '================================================';
  RAISE NOTICE '  Configuration des accès initiaux';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'User ID: %', first_user_id;
  RAISE NOTICE 'Organisations: %', orgs_count;

  INSERT INTO public.user_organization_access (user_id, organization_id, role)
  SELECT first_user_id, id, 'admin'
  FROM public.organizations
  ON CONFLICT (user_id, organization_id) DO UPDATE SET role = EXCLUDED.role;

  SELECT COUNT(*) INTO accesses_created
  FROM public.user_organization_access
  WHERE user_id = first_user_id;

  RAISE NOTICE 'Accès créés: %', accesses_created;
  RAISE NOTICE '================================================';
  RAISE NOTICE '  ✅ Configuration terminée avec succès!';
  RAISE NOTICE '================================================';
END $$;

-- ================================================
-- ÉTAPE 5: VÉRIFICATION
-- ================================================

SELECT
  u.email as "Email",
  o.name as "Organisation",
  uoa.role as "Rôle"
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
ORDER BY uoa.created_at DESC;
