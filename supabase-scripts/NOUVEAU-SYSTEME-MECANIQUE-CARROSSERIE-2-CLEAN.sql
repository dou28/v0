-- ============================================
-- SYSTÈME "MÉCANIQUE ET CARROSSERIE 2" - CLEAN
-- ============================================
-- ⚠️ SUPPRIME LES ANCIENNES TABLES ET EN CRÉE DE NOUVELLES
-- ============================================

-- ============================================
-- 🗑️ SUPPRESSION DES ANCIENNES TABLES
-- ============================================

DROP TABLE IF EXISTS interventions CASCADE;
DROP TABLE IF EXISTS vehicules CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS notes CASCADE;

-- Supprimer la fonction trigger si elle existe
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- ============================================
-- 1️⃣ FONCTION TRIGGER POUR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 2️⃣ TABLE CLIENTS
-- ============================================

CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom TEXT NOT NULL,
  telephone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_clients_nom ON clients(nom);
CREATE INDEX idx_clients_email ON clients(email);

-- Trigger pour updated_at
CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 3️⃣ TABLE VEHICULES
-- ============================================

CREATE TABLE vehicules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plaque TEXT NOT NULL UNIQUE,
  marque TEXT NOT NULL,
  modele TEXT NOT NULL,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_vehicules_plaque ON vehicules(plaque);
CREATE INDEX idx_vehicules_client_id ON vehicules(client_id);

-- Trigger pour updated_at
CREATE TRIGGER update_vehicules_updated_at
  BEFORE UPDATE ON vehicules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 4️⃣ TABLE INTERVENTIONS
-- ============================================

CREATE TABLE interventions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('mecanique', 'carrosserie')),
  vehicule_id UUID NOT NULL REFERENCES vehicules(id) ON DELETE CASCADE,
  descriptif TEXT NOT NULL,
  pieces TEXT,
  prix_pieces NUMERIC(10,2) DEFAULT 0,
  temps_estime INTEGER, -- en minutes
  taux_horaire NUMERIC(10,2) DEFAULT 0,
  technicien TEXT,
  statut TEXT NOT NULL DEFAULT 'en_cours' CHECK (statut IN ('en_cours', 'fini')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_interventions_vehicule_id ON interventions(vehicule_id);
CREATE INDEX idx_interventions_statut ON interventions(statut);
CREATE INDEX idx_interventions_type ON interventions(type);
CREATE INDEX idx_interventions_created_at ON interventions(created_at DESC);

-- Trigger pour updated_at
CREATE TRIGGER update_interventions_updated_at
  BEFORE UPDATE ON interventions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 5️⃣ TABLE NOTES
-- ============================================

CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contenu TEXT NOT NULL,
  date TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_notes_date ON notes(date DESC);

-- Trigger pour updated_at
CREATE TRIGGER update_notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 🔐 ROW LEVEL SECURITY (RLS)
-- ============================================

-- Activer RLS sur toutes les tables
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicules ENABLE ROW LEVEL SECURITY;
ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Politiques d'accès : Tous les utilisateurs authentifiés peuvent tout faire
CREATE POLICY "Enable all for authenticated users on clients"
  ON clients FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on vehicules"
  ON vehicules FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on interventions"
  ON interventions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable all for authenticated users on notes"
  ON notes FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- ✅ VÉRIFICATION FINALE
-- ============================================

-- Lister toutes les tables créées avec leurs colonnes
SELECT 
  '✅ TABLE clients' as status,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'clients'
  AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 
  '✅ TABLE vehicules' as status,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'vehicules'
  AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 
  '✅ TABLE interventions' as status,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'interventions'
  AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 
  '✅ TABLE notes' as status,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'notes'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Lister les relations (Foreign Keys)
SELECT 
  '✅ FOREIGN KEYS' as status,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN ('clients', 'vehicules', 'interventions', 'notes')
ORDER BY tc.table_name;
