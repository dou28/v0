-- ✅ CRÉATION TABLE ENTREPRISES DE TAXI
-- Permet de gérer plusieurs entreprises de taxi au sein d'une organisation

-- 1. Créer la table taxi_companies
CREATE TABLE IF NOT EXISTS public.taxi_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  siret text,
  headquarters text,
  contacts jsonb DEFAULT '[]'::jsonb,
  pro_cards jsonb DEFAULT '[]'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

-- 2. Ajouter un index sur organization_id pour les performances
CREATE INDEX IF NOT EXISTS idx_taxi_companies_organization 
ON taxi_companies(organization_id);

-- 3. Ajouter la colonne taxi_company_id à la table vehicles (si elle n'existe pas)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'taxi_company_id'
  ) THEN
    ALTER TABLE vehicles 
    ADD COLUMN taxi_company_id uuid REFERENCES taxi_companies(id) ON DELETE SET NULL;
    
    CREATE INDEX idx_vehicles_taxi_company ON vehicles(taxi_company_id);
  END IF;
END $$;

-- 4. Créer le trigger pour updated_at
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON taxi_companies;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON taxi_companies
  FOR EACH ROW
  EXECUTE FUNCTION trigger_set_updated_at();

-- 5. Activer RLS
ALTER TABLE taxi_companies ENABLE ROW LEVEL SECURITY;

-- 6. Policies RLS pour taxi_companies
-- SELECT : Voir les entreprises de sa propre organisation
DROP POLICY IF EXISTS "Users can view taxi companies of their organization" ON taxi_companies;
CREATE POLICY "Users can view taxi companies of their organization"
ON taxi_companies FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- INSERT : Les admins et managers peuvent créer des entreprises
DROP POLICY IF EXISTS "Admins and managers can create taxi companies" ON taxi_companies;
CREATE POLICY "Admins and managers can create taxi companies"
ON taxi_companies FOR INSERT
WITH CHECK (
  organization_id IN (
    SELECT om.organization_id 
    FROM organization_members om
    JOIN user_profiles up ON up.id = om.user_id
    WHERE om.user_id = auth.uid()
      AND up.role IN ('admin', 'manager')
  )
);

-- UPDATE : Les admins et managers peuvent modifier les entreprises de leur organisation
DROP POLICY IF EXISTS "Admins and managers can update taxi companies" ON taxi_companies;
CREATE POLICY "Admins and managers can update taxi companies"
ON taxi_companies FOR UPDATE
USING (
  organization_id IN (
    SELECT om.organization_id 
    FROM organization_members om
    JOIN user_profiles up ON up.id = om.user_id
    WHERE om.user_id = auth.uid()
      AND up.role IN ('admin', 'manager')
  )
);

-- DELETE : Seuls les admins peuvent supprimer des entreprises
DROP POLICY IF EXISTS "Admins can delete taxi companies" ON taxi_companies;
CREATE POLICY "Admins can delete taxi companies"
ON taxi_companies FOR DELETE
USING (
  organization_id IN (
    SELECT om.organization_id 
    FROM organization_members om
    JOIN user_profiles up ON up.id = om.user_id
    WHERE om.user_id = auth.uid()
      AND up.role = 'admin'
  )
);

-- 7. Vérification
SELECT 
  '✅ TABLE CRÉÉE' as status,
  COUNT(*) as nb_tables
FROM information_schema.tables 
WHERE table_name = 'taxi_companies';

-- 8. Afficher la structure
SELECT 
  column_name as "Colonne",
  data_type as "Type",
  is_nullable as "Nullable"
FROM information_schema.columns
WHERE table_name = 'taxi_companies'
ORDER BY ordinal_position;
