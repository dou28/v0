-- Script pour créer la table techniciens_sci

-- 1️⃣ Créer la table techniciens_sci
CREATE TABLE IF NOT EXISTS techniciens_sci (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  prenom TEXT,
  date_debut DATE NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('mecanique', 'carrosserie')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2️⃣ Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_techniciens_sci_organization_id ON techniciens_sci(organization_id);
CREATE INDEX IF NOT EXISTS idx_techniciens_sci_nom ON techniciens_sci(nom);
CREATE INDEX IF NOT EXISTS idx_techniciens_sci_type ON techniciens_sci(type);

-- 3️⃣ Trigger pour updated_at
CREATE OR REPLACE FUNCTION update_techniciens_sci_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_techniciens_sci_updated_at
  BEFORE UPDATE ON techniciens_sci
  FOR EACH ROW
  EXECUTE FUNCTION update_techniciens_sci_updated_at();

-- 4️⃣ CRÉER LES POLITIQUES RLS
ALTER TABLE techniciens_sci ENABLE ROW LEVEL SECURITY;

-- Politique pour lire les techniciens de l'organisation
DROP POLICY IF EXISTS "Enable read access for organization members" ON techniciens_sci;
CREATE POLICY "Enable read access for organization members" ON techniciens_sci
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Politique pour insérer des techniciens
DROP POLICY IF EXISTS "Enable insert for organization members" ON techniciens_sci;
CREATE POLICY "Enable insert for organization members" ON techniciens_sci
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Politique pour mettre à jour les techniciens
DROP POLICY IF EXISTS "Enable update for organization members" ON techniciens_sci;
CREATE POLICY "Enable update for organization members" ON techniciens_sci
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Politique pour supprimer les techniciens
DROP POLICY IF EXISTS "Enable delete for organization members" ON techniciens_sci;
CREATE POLICY "Enable delete for organization members" ON techniciens_sci
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- ✅ Vérification
DO $$
BEGIN
    RAISE NOTICE '✅ Table techniciens_sci créée';
    RAISE NOTICE '✅ Index créés';
    RAISE NOTICE '✅ Trigger updated_at créé';
    RAISE NOTICE '✅ RLS policies créées';
END $$;
