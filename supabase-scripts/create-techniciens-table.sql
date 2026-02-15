-- ============================================
-- 🔧 CRÉATION TABLE TECHNICIENS
-- ============================================
-- Date: 11 Janvier 2026
-- Description: Table pour gérer les techniciens (mécanique + carrosserie)

-- Créer la fonction trigger pour updated_at si elle n'existe pas
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer la table techniciens
CREATE TABLE IF NOT EXISTS techniciens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  specialite TEXT NOT NULL CHECK (specialite IN ('mecanique', 'carrosserie', 'les deux')),
  telephone TEXT,
  email TEXT,
  date_embauche DATE,
  is_actif BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_techniciens_organization ON techniciens(organization_id);
CREATE INDEX IF NOT EXISTS idx_techniciens_specialite ON techniciens(specialite);
CREATE INDEX IF NOT EXISTS idx_techniciens_actif ON techniciens(is_actif);

-- Trigger pour updated_at
CREATE OR REPLACE TRIGGER set_techniciens_updated_at
  BEFORE UPDATE ON techniciens
  FOR EACH ROW
  EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================
-- 🔒 RLS POLICIES
-- ============================================

-- Activer RLS
ALTER TABLE techniciens ENABLE ROW LEVEL SECURITY;

-- Policy SELECT: Voir les techniciens de son organisation
CREATE POLICY "Users can view techniciens of their organization"
  ON techniciens FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Policy INSERT: Admins et managers peuvent ajouter des techniciens
CREATE POLICY "Admins and managers can insert techniciens"
  ON techniciens FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM organization_members om
      JOIN user_profiles up ON om.user_id = up.id
      WHERE om.user_id = auth.uid()
        AND om.organization_id = techniciens.organization_id
        AND up.role IN ('admin', 'manager')
    )
  );

-- Policy UPDATE: Admins et managers peuvent modifier des techniciens
CREATE POLICY "Admins and managers can update techniciens"
  ON techniciens FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members om
      JOIN user_profiles up ON om.user_id = up.id
      WHERE om.user_id = auth.uid()
        AND om.organization_id = techniciens.organization_id
        AND up.role IN ('admin', 'manager')
    )
  );

-- Policy DELETE: Admins et managers peuvent supprimer des techniciens
CREATE POLICY "Admins and managers can delete techniciens"
  ON techniciens FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members om
      JOIN user_profiles up ON om.user_id = up.id
      WHERE om.user_id = auth.uid()
        AND om.organization_id = techniciens.organization_id
        AND up.role IN ('admin', 'manager')
    )
  );

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

SELECT 
  '✅ Table techniciens créée avec succès' as status,
  COUNT(*) as nb_policies
FROM pg_policies 
WHERE tablename = 'techniciens';
