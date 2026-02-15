-- Table pour stocker les Google Sheets par organisation
CREATE TABLE IF NOT EXISTS organization_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sheet_id TEXT NOT NULL UNIQUE,
  sheet_url TEXT NOT NULL,
  sheet_name TEXT NOT NULL,
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_org_sheet UNIQUE (organization_id)
);

-- Index pour les recherches rapides
CREATE INDEX IF NOT EXISTS idx_organization_sheets_org_id ON organization_sheets(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_sheets_sheet_id ON organization_sheets(sheet_id);

-- RLS (Row Level Security)
ALTER TABLE organization_sheets ENABLE ROW LEVEL SECURITY;

-- Policy: Les utilisateurs peuvent voir les sheets de leurs organisations
CREATE POLICY "Users can view sheets of their organizations"
  ON organization_sheets
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_members.organization_id = organization_sheets.organization_id
      AND organization_members.user_id = auth.uid()
    )
  );

-- Policy: Les admins peuvent créer/mettre à jour les sheets
CREATE POLICY "Admins can manage sheets"
  ON organization_sheets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_members.organization_id = organization_sheets.organization_id
      AND organization_members.user_id = auth.uid()
      AND organization_members.role IN ('admin', 'creator')
    )
  );

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_organization_sheets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_organization_sheets_updated_at
  BEFORE UPDATE ON organization_sheets
  FOR EACH ROW
  EXECUTE FUNCTION update_organization_sheets_updated_at();
