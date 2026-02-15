-- 🔧 CRÉATION : Table interventions
-- Pour remplacer les données fictives de MechanicManager et BodyworkManager

-- ============================================
-- 1️⃣ CRÉER LA TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS interventions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  
  -- Type d'intervention
  type TEXT NOT NULL, -- 'mecanique', 'carrosserie', 'entretien', 'reparation'
  
  -- Détails
  description TEXT NOT NULL,
  pieces_requises TEXT,
  prix_pieces NUMERIC DEFAULT 0,
  taux_horaire NUMERIC DEFAULT 50,
  temps_estime NUMERIC DEFAULT 1, -- en heures
  
  -- Statut
  statut TEXT DEFAULT 'en_attente', -- 'en_attente', 'en_cours', 'termine', 'annule'
  priorite TEXT DEFAULT 'normale', -- 'urgente', 'haute', 'normale', 'basse'
  
  -- Dates
  date_debut DATE,
  date_fin DATE,
  date_prevue DATE,
  
  -- Personnel
  technicien TEXT,
  carrossier TEXT,
  
  -- Facturation
  cout_total NUMERIC DEFAULT 0,
  facture_envoyee BOOLEAN DEFAULT FALSE,
  
  -- Références
  vehicule_immatriculation TEXT, -- Pour affichage rapide
  client_nom TEXT, -- Pour affichage rapide
  
  -- Métadonnées
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id)
);

-- ============================================
-- 2️⃣ INDEX POUR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_interventions_organization ON interventions(organization_id);
CREATE INDEX IF NOT EXISTS idx_interventions_vehicle ON interventions(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_interventions_client ON interventions(client_id);
CREATE INDEX IF NOT EXISTS idx_interventions_statut ON interventions(statut);
CREATE INDEX IF NOT EXISTS idx_interventions_type ON interventions(type);
CREATE INDEX IF NOT EXISTS idx_interventions_date_debut ON interventions(date_debut);

-- ============================================
-- 3️⃣ RLS POLICIES
-- ============================================

ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;

-- SELECT : Membres de l'organisation + Admins
DROP POLICY IF EXISTS "Users can view interventions of their organizations" ON interventions;
CREATE POLICY "Users can view interventions of their organizations"
ON interventions
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- INSERT : Managers + Admins
DROP POLICY IF EXISTS "Managers can create interventions" ON interventions;
CREATE POLICY "Managers can create interventions"
ON interventions
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- UPDATE : Managers + Admins
DROP POLICY IF EXISTS "Managers can update interventions" ON interventions;
CREATE POLICY "Managers can update interventions"
ON interventions
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- DELETE : Admins uniquement
DROP POLICY IF EXISTS "Admins can delete interventions" ON interventions;
CREATE POLICY "Admins can delete interventions"
ON interventions
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- ============================================
-- 4️⃣ TRIGGER POUR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_interventions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_interventions_updated_at ON interventions;
CREATE TRIGGER trigger_interventions_updated_at
BEFORE UPDATE ON interventions
FOR EACH ROW
EXECUTE FUNCTION update_interventions_updated_at();

-- ============================================
-- 5️⃣ VÉRIFICATION
-- ============================================

SELECT 
  '✅ TABLE CRÉÉE' as resultat,
  COUNT(*) as nb_colonnes
FROM information_schema.columns
WHERE table_name = 'interventions';

SELECT 
  '✅ RLS POLICIES' as resultat,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename = 'interventions';

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ TABLE interventions CRÉÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Cette table remplace les données fictives de :';
  RAISE NOTICE '   - MechanicManager';
  RAISE NOTICE '   - BodyworkManager';
  RAISE NOTICE '';
  RAISE NOTICE '✅ RLS configuré correctement';
  RAISE NOTICE '✅ Index créés pour performance';
  RAISE NOTICE '✅ Trigger updated_at ajouté';
  RAISE NOTICE '========================================';
END $$;
