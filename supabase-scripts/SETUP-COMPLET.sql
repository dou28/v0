-- ====================================
-- SCRIPT COMPLET: Configuration complète de la base de données
-- Description: Exécutez ce script dans Supabase SQL Editor
-- ====================================

-- ================================================
-- PARTIE 1: Créer la table user_organization_access
-- ================================================

CREATE TABLE IF NOT EXISTS public.user_organization_access (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('admin', 'manager', 'user', 'viewer')) NOT NULL DEFAULT 'user',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, organization_id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_user_org_access_user ON public.user_organization_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_org ON public.user_organization_access(organization_id);
CREATE INDEX IF NOT EXISTS idx_user_org_access_role ON public.user_organization_access(role);

-- Activer RLS
ALTER TABLE public.user_organization_access ENABLE ROW LEVEL SECURITY;

-- Fonction pour updated_at
CREATE OR REPLACE FUNCTION update_user_org_access_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS trigger_update_user_org_access_updated_at ON public.user_organization_access;
CREATE TRIGGER trigger_update_user_org_access_updated_at
  BEFORE UPDATE ON public.user_organization_access
  FOR EACH ROW
  EXECUTE FUNCTION update_user_org_access_updated_at();

-- ================================================
-- PARTIE 2: Politiques RLS pour user_organization_access
-- ================================================

-- Supprimer anciennes politiques
DROP POLICY IF EXISTS "Users can view their own access" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can view all access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can insert access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can update access in their organizations" ON public.user_organization_access;
DROP POLICY IF EXISTS "Admins can delete access in their organizations" ON public.user_organization_access;

-- Nouvelles politiques permissives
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

CREATE POLICY "Users can insert organization access"
  ON public.user_organization_access
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
    OR user_id = auth.uid()
  );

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

-- ================================================
-- PARTIE 3: Créer la table driver_assignments
-- ================================================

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

-- Index
CREATE INDEX IF NOT EXISTS idx_driver_assignments_vehicle ON public.driver_assignments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_driver ON public.driver_assignments(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_org ON public.driver_assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_status ON public.driver_assignments(status);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_dates ON public.driver_assignments(assignment_date, unassignment_date);

-- Activer RLS
ALTER TABLE public.driver_assignments ENABLE ROW LEVEL SECURITY;

-- Fonction pour updated_at
CREATE OR REPLACE FUNCTION update_driver_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS trigger_update_driver_assignments_updated_at ON public.driver_assignments;
CREATE TRIGGER trigger_update_driver_assignments_updated_at
  BEFORE UPDATE ON public.driver_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_driver_assignments_updated_at();

-- ================================================
-- PARTIE 4: Politiques RLS pour driver_assignments
-- ================================================

CREATE POLICY "Users can view driver_assignments of their organization"
  ON public.driver_assignments
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert driver_assignments in their organization"
  ON public.driver_assignments
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update driver_assignments in their organization"
  ON public.driver_assignments
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete driver_assignments in their organization"
  ON public.driver_assignments
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.user_organization_access
      WHERE user_id = auth.uid()
    )
  );

-- ================================================
-- PARTIE 5: Créer les accès initiaux
-- ================================================

-- Donner accès admin au premier utilisateur pour toutes les organisations
DO $$
DECLARE
  first_user_id uuid;
  orgs_count integer;
  accesses_created integer;
BEGIN
  -- Récupérer le premier utilisateur créé
  SELECT id INTO first_user_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;

  -- Compter les organisations
  SELECT COUNT(*) INTO orgs_count FROM public.organizations;

  -- Afficher l'ID trouvé
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Configuration des accès initiaux';
  RAISE NOTICE '====================================';
  RAISE NOTICE 'User ID trouvé: %', first_user_id;
  RAISE NOTICE 'Nombre d''organisations: %', orgs_count;

  -- Créer les accès pour toutes les organisations
  INSERT INTO public.user_organization_access (user_id, organization_id, role)
  SELECT
    first_user_id as user_id,
    id as organization_id,
    'admin' as role
  FROM public.organizations
  ON CONFLICT (user_id, organization_id) DO UPDATE
  SET role = EXCLUDED.role;

  -- Compter les accès créés
  SELECT COUNT(*) INTO accesses_created
  FROM public.user_organization_access
  WHERE user_id = first_user_id;

  RAISE NOTICE 'Accès créés: %', accesses_created;
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Configuration terminée avec succès!';
  RAISE NOTICE '====================================';
END $$;

-- ================================================
-- PARTIE 6: Vérification finale
-- ================================================

-- Afficher tous les accès créés
SELECT
  '=====================================' as separator
UNION ALL
SELECT 'VÉRIFICATION DES ACCÈS' as separator
UNION ALL
SELECT '=====================================' as separator;

SELECT
  u.email as "Email Utilisateur",
  o.name as "Organisation",
  uoa.role as "Rôle",
  uoa.created_at as "Créé le"
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
ORDER BY uoa.created_at DESC;

-- Afficher le statut des tables
SELECT
  '=====================================' as separator
UNION ALL
SELECT 'STATUT DES TABLES' as separator
UNION ALL
SELECT '=====================================' as separator;

SELECT
  'user_organization_access' as "Table",
  COUNT(*) as "Nombre d''entrées"
FROM public.user_organization_access
UNION ALL
SELECT
  'driver_assignments' as "Table",
  COUNT(*) as "Nombre d''entrées"
FROM public.driver_assignments;

-- Message final
SELECT
  '=====================================' as message
UNION ALL
SELECT '✅ CONFIGURATION TERMINÉE' as message
UNION ALL
SELECT '=====================================' as message
UNION ALL
SELECT 'Vous pouvez maintenant:' as message
UNION ALL
SELECT '- Ajouter des utilisateurs' as message
UNION ALL
SELECT '- Supprimer des utilisateurs' as message
UNION ALL
SELECT '- Voir l''historique des assignations' as message
UNION ALL
SELECT '=====================================' as message;
