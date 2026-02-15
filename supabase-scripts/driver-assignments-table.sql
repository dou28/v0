-- ====================================
-- SCRIPT: Création table driver_assignments
-- Description: Historique des assignations chauffeurs-véhicules
-- ====================================

-- Créer la table driver_assignments
CREATE TABLE IF NOT EXISTS public.driver_assignments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_id uuid REFERENCES public.drivers(id) ON DELETE CASCADE,
  vehicle_immatriculation text,  -- Cache pour affichage rapide
  driver_name text,              -- Cache pour affichage rapide
  assignment_date timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  unassignment_date timestamp with time zone,
  status text CHECK (status IN ('assigned', 'unassigned')) NOT NULL DEFAULT 'assigned',
  notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_driver_assignments_vehicle ON public.driver_assignments(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_driver ON public.driver_assignments(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_org ON public.driver_assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_status ON public.driver_assignments(status);
CREATE INDEX IF NOT EXISTS idx_driver_assignments_dates ON public.driver_assignments(assignment_date, unassignment_date);

-- Activer RLS (Row Level Security)
ALTER TABLE public.driver_assignments ENABLE ROW LEVEL SECURITY;

-- Politique RLS: Les utilisateurs voient uniquement les assignations de leur organisation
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

-- Politique RLS: Les utilisateurs peuvent insérer des assignations dans leur organisation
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

-- Politique RLS: Les utilisateurs peuvent mettre à jour les assignations de leur organisation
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

-- Politique RLS: Les utilisateurs peuvent supprimer les assignations de leur organisation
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

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_driver_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS trigger_update_driver_assignments_updated_at ON public.driver_assignments;
CREATE TRIGGER trigger_update_driver_assignments_updated_at
  BEFORE UPDATE ON public.driver_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_driver_assignments_updated_at();

-- Commentaires sur la table et les colonnes
COMMENT ON TABLE public.driver_assignments IS 'Historique des assignations de chauffeurs aux véhicules';
COMMENT ON COLUMN public.driver_assignments.vehicle_immatriculation IS 'Cache de l''immatriculation du véhicule pour affichage rapide';
COMMENT ON COLUMN public.driver_assignments.driver_name IS 'Cache du nom du chauffeur pour affichage rapide';
COMMENT ON COLUMN public.driver_assignments.assignment_date IS 'Date de début d''assignation';
COMMENT ON COLUMN public.driver_assignments.unassignment_date IS 'Date de fin d''assignation (null si toujours assigné)';
COMMENT ON COLUMN public.driver_assignments.status IS 'Statut: assigned (actif) ou unassigned (terminé)';
