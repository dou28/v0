-- ============================================
-- AJOUTER organization_id AUX TABLES MCO
-- ============================================

-- 1️⃣ Ajouter organization_id à clients_mco
ALTER TABLE clients_mco
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_clients_mco_organization_id ON clients_mco(organization_id);

-- 2️⃣ Ajouter organization_id à vehicles_mco
ALTER TABLE vehicles_mco
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_vehicles_mco_organization_id ON vehicles_mco(organization_id);

-- 3️⃣ Ajouter organization_id à interventions_mco
ALTER TABLE interventions_mco
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_interventions_mco_organization_id ON interventions_mco(organization_id);

-- 4️⃣ Ajouter organization_id à notes_mco
ALTER TABLE notes_mco
ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_notes_mco_organization_id ON notes_mco(organization_id);

-- ============================================
-- METTRE À JOUR LES POLITIQUES RLS
-- ============================================

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Enable all for authenticated users on clients_mco" ON clients_mco;
DROP POLICY IF EXISTS "Enable all for authenticated users on vehicles_mco" ON vehicles_mco;
DROP POLICY IF EXISTS "Enable all for authenticated users on interventions_mco" ON interventions_mco;
DROP POLICY IF EXISTS "Enable all for authenticated users on notes_mco" ON notes_mco;

-- Nouvelles politiques simplifiées pour clients_mco
CREATE POLICY "Enable all for authenticated users on clients_mco"
  ON clients_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Nouvelles politiques simplifiées pour vehicles_mco
CREATE POLICY "Enable all for authenticated users on vehicles_mco"
  ON vehicles_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Nouvelles politiques simplifiées pour interventions_mco
CREATE POLICY "Enable all for authenticated users on interventions_mco"
  ON interventions_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Nouvelles politiques simplifiées pour notes_mco
CREATE POLICY "Enable all for authenticated users on notes_mco"
  ON notes_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- METTRE À JOUR LES VUES
-- ============================================

DROP VIEW IF EXISTS v_interventions_complete;

CREATE OR REPLACE VIEW v_interventions_complete AS
SELECT 
  i.*,
  c.nom as client_nom,
  c.prenom as client_prenom,
  c.telephone as client_telephone,
  v.immatriculation as vehicule_immat,
  v.marque as vehicule_marque,
  v.modele as vehicule_modele
FROM interventions_mco i
JOIN clients_mco c ON c.id = i.client_id
JOIN vehicles_mco v ON v.id = i.vehicule_id;

DROP VIEW IF EXISTS v_stats_interventions;

CREATE OR REPLACE VIEW v_stats_interventions AS
SELECT 
  type,
  statut,
  COUNT(*) as nombre,
  SUM(total) as ca_total,
  AVG(total) as ca_moyen,
  organization_id
FROM interventions_mco
GROUP BY type, statut, organization_id;

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

SELECT 
  '✅ organization_id ajouté à' as status,
  table_name
FROM information_schema.columns
WHERE table_name LIKE '%_mco'
  AND column_name = 'organization_id'
  AND table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;
