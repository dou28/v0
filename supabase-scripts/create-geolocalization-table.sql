-- =============================================
-- Table: geolocalization_devices
-- Description: Stocke les informations des boitiers de géolocalisation
-- =============================================

-- Créer la table geolocalization_devices
CREATE TABLE IF NOT EXISTS public.geolocalization_devices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
  
  -- Informations du boîtier
  serial_number VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  sn VARCHAR(100),
  ck VARCHAR(100),
  
  -- Métadonnées
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Contrainte d'unicité
  UNIQUE(organization_id, serial_number)
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_geolocalization_organization 
  ON public.geolocalization_devices(organization_id);
  
CREATE INDEX IF NOT EXISTS idx_geolocalization_vehicle 
  ON public.geolocalization_devices(vehicle_id);

-- Activer RLS (Row Level Security)
ALTER TABLE public.geolocalization_devices ENABLE ROW LEVEL SECURITY;

-- Politique RLS : Les utilisateurs peuvent voir les boîtiers de leur organisation
CREATE POLICY "Users can view geolocalization devices in their organization"
  ON public.geolocalization_devices
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM public.organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent créer des boîtiers dans leur organisation
CREATE POLICY "Users can create geolocalization devices in their organization"
  ON public.geolocalization_devices
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id 
      FROM public.organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent modifier les boîtiers de leur organisation
CREATE POLICY "Users can update geolocalization devices in their organization"
  ON public.geolocalization_devices
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM public.organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Politique RLS : Les utilisateurs peuvent supprimer les boîtiers de leur organisation
CREATE POLICY "Users can delete geolocalization devices in their organization"
  ON public.geolocalization_devices
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM public.organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_geolocalization_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
CREATE TRIGGER trigger_update_geolocalization_updated_at
  BEFORE UPDATE ON public.geolocalization_devices
  FOR EACH ROW
  EXECUTE FUNCTION update_geolocalization_updated_at();

-- Commentaires
COMMENT ON TABLE public.geolocalization_devices IS 'Stocke les informations des boîtiers de géolocalisation des véhicules';
COMMENT ON COLUMN public.geolocalization_devices.serial_number IS 'Numéro de série du boîtier';
COMMENT ON COLUMN public.geolocalization_devices.email IS 'Email associé au boîtier';
COMMENT ON COLUMN public.geolocalization_devices.sn IS 'SN du boîtier';
COMMENT ON COLUMN public.geolocalization_devices.ck IS 'CK du boîtier';
