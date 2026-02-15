-- Table pour stocker les paramètres de la grille tarifaire
CREATE TABLE IF NOT EXISTS grille_tarifaire_carrosserie_params (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  cout_mo_heure NUMERIC(10,2) NOT NULL DEFAULT 40,
  marge_percentage NUMERIC(5,2) NOT NULL DEFAULT 20,
  tarif_horaire_vente_ht NUMERIC(10,2) NOT NULL DEFAULT 48,
  equiv_ut_heures NUMERIC(5,2) NOT NULL DEFAULT 1,
  prix_ut_ht NUMERIC(10,2) NOT NULL DEFAULT 48,
  tva_percentage NUMERIC(5,2) NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id)
);

-- Table pour stocker les opérations de la grille tarifaire
CREATE TABLE IF NOT EXISTS grille_tarifaire_carrosserie_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  operation TEXT NOT NULL,
  heures NUMERIC(5,2) NOT NULL,
  materiaux_euro NUMERIC(10,2) NOT NULL DEFAULT 0,
  base_ht_calc NUMERIC(10,2),
  prix_affiche_ht NUMERIC(10,2) NOT NULL,
  prix_ttc NUMERIC(10,2),
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table pour stocker les majors usuelles
CREATE TABLE IF NOT EXISTS grille_tarifaire_carrosserie_majors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  libelle TEXT NOT NULL,
  ordre INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_grille_tarifaire_params_org ON grille_tarifaire_carrosserie_params(organization_id);
CREATE INDEX IF NOT EXISTS idx_grille_tarifaire_operations_org ON grille_tarifaire_carrosserie_operations(organization_id);
CREATE INDEX IF NOT EXISTS idx_grille_tarifaire_majors_org ON grille_tarifaire_carrosserie_majors(organization_id);

-- RLS Policies
ALTER TABLE grille_tarifaire_carrosserie_params ENABLE ROW LEVEL SECURITY;
ALTER TABLE grille_tarifaire_carrosserie_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE grille_tarifaire_carrosserie_majors ENABLE ROW LEVEL SECURITY;

-- Policies pour params
DROP POLICY IF EXISTS "Enable read access for organization members" ON grille_tarifaire_carrosserie_params;
CREATE POLICY "Enable read access for organization members" ON grille_tarifaire_carrosserie_params
FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_params.organization_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Enable write access for organization members" ON grille_tarifaire_carrosserie_params;
CREATE POLICY "Enable write access for organization members" ON grille_tarifaire_carrosserie_params
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_params.organization_id AND user_id = auth.uid())
);

-- Policies pour operations
DROP POLICY IF EXISTS "Enable read access for organization members" ON grille_tarifaire_carrosserie_operations;
CREATE POLICY "Enable read access for organization members" ON grille_tarifaire_carrosserie_operations
FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_operations.organization_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Enable write access for organization members" ON grille_tarifaire_carrosserie_operations;
CREATE POLICY "Enable write access for organization members" ON grille_tarifaire_carrosserie_operations
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_operations.organization_id AND user_id = auth.uid())
);

-- Policies pour majors
DROP POLICY IF EXISTS "Enable read access for organization members" ON grille_tarifaire_carrosserie_majors;
CREATE POLICY "Enable read access for organization members" ON grille_tarifaire_carrosserie_majors
FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_majors.organization_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Enable write access for organization members" ON grille_tarifaire_carrosserie_majors;
CREATE POLICY "Enable write access for organization members" ON grille_tarifaire_carrosserie_majors
FOR ALL USING (
  EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = grille_tarifaire_carrosserie_majors.organization_id AND user_id = auth.uid())
);

-- Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_grille_tarifaire_params_updated_at ON grille_tarifaire_carrosserie_params;
CREATE TRIGGER set_grille_tarifaire_params_updated_at
BEFORE UPDATE ON grille_tarifaire_carrosserie_params
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_grille_tarifaire_operations_updated_at ON grille_tarifaire_carrosserie_operations;
CREATE TRIGGER set_grille_tarifaire_operations_updated_at
BEFORE UPDATE ON grille_tarifaire_carrosserie_operations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_grille_tarifaire_majors_updated_at ON grille_tarifaire_carrosserie_majors;
CREATE TRIGGER set_grille_tarifaire_majors_updated_at
BEFORE UPDATE ON grille_tarifaire_carrosserie_majors
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
