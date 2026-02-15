-- ============================================
-- ATELIER 2.0 - TABLES MCO
-- ============================================
-- Tables : clients_mco, vehicles_mco, interventions_mco, notes_mco
-- ============================================

-- ============================================
-- 🗑️ SUPPRESSION DES ANCIENNES TABLES
-- ============================================

DROP TABLE IF EXISTS interventions_mco CASCADE;
DROP TABLE IF EXISTS vehicles_mco CASCADE;
DROP TABLE IF EXISTS clients_mco CASCADE;
DROP TABLE IF EXISTS notes_mco CASCADE;

-- ============================================
-- 1️⃣ TABLE clients_mco
-- ============================================

CREATE TABLE clients_mco (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL,
  prenom TEXT,
  entreprise TEXT,
  telephone TEXT,
  email TEXT,
  adresse TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_clients_mco_nom ON clients_mco(nom);
CREATE INDEX idx_clients_mco_email ON clients_mco(email);

-- ============================================
-- 2️⃣ TABLE vehicles_mco
-- ============================================

CREATE TABLE vehicles_mco (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  immatriculation TEXT NOT NULL UNIQUE,
  marque TEXT NOT NULL,
  modele TEXT NOT NULL,
  annee INTEGER,
  vin TEXT,
  proprietaire_id UUID NOT NULL REFERENCES clients_mco(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_vehicles_mco_immatriculation ON vehicles_mco(immatriculation);
CREATE INDEX idx_vehicles_mco_proprietaire_id ON vehicles_mco(proprietaire_id);

-- ============================================
-- 3️⃣ TABLE interventions_mco
-- ============================================

CREATE TABLE interventions_mco (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('mecanique', 'carrosserie')),
  client_id UUID NOT NULL REFERENCES clients_mco(id) ON DELETE CASCADE,
  vehicule_id UUID NOT NULL REFERENCES vehicles_mco(id) ON DELETE CASCADE,
  descriptif TEXT NOT NULL,
  pieces TEXT,
  prix_pieces NUMERIC(10,2) DEFAULT 0,
  temps_heures NUMERIC(10,2) DEFAULT 0,
  taux_horaire NUMERIC(10,2) DEFAULT 50,
  technicien TEXT,
  total NUMERIC(10,2) GENERATED ALWAYS AS ((temps_heures * taux_horaire) + prix_pieces) STORED,
  statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'fini')),
  date_debut TIMESTAMPTZ DEFAULT NOW(),
  date_fin TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_interventions_mco_client_id ON interventions_mco(client_id);
CREATE INDEX idx_interventions_mco_vehicule_id ON interventions_mco(vehicule_id);
CREATE INDEX idx_interventions_mco_statut ON interventions_mco(statut);
CREATE INDEX idx_interventions_mco_type ON interventions_mco(type);
CREATE INDEX idx_interventions_mco_created_at ON interventions_mco(created_at DESC);

-- ============================================
-- 4️⃣ TABLE notes_mco
-- ============================================

CREATE TABLE notes_mco (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contenu TEXT NOT NULL,
  couleur TEXT DEFAULT 'yellow',
  important BOOLEAN DEFAULT false,
  date TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_notes_mco_date ON notes_mco(date DESC);
CREATE INDEX idx_notes_mco_important ON notes_mco(important);

-- ============================================
-- 🔐 ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE clients_mco ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles_mco ENABLE ROW LEVEL SECURITY;
ALTER TABLE interventions_mco ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes_mco ENABLE ROW LEVEL SECURITY;

-- Politiques : Accès complet pour les utilisateurs authentifiés
CREATE POLICY "Enable all for authenticated users on clients_mco"
  ON clients_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on vehicles_mco"
  ON vehicles_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on interventions_mco"
  ON interventions_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on notes_mco"
  ON notes_mco FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- 📊 VUES UTILES
-- ============================================

-- Vue : Interventions avec toutes les infos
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

-- Vue : Statistiques par type
CREATE OR REPLACE VIEW v_stats_interventions AS
SELECT 
  type,
  statut,
  COUNT(*) as nombre,
  SUM(total) as ca_total,
  AVG(total) as ca_moyen
FROM interventions_mco
GROUP BY type, statut;

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

SELECT 
  '✅ TABLES CRÉÉES' as status,
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as nb_colonnes
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name LIKE '%_mco'
ORDER BY table_name;
