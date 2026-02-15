-- 🔧 CRÉATION : Table interventions (VERSION PROPRE)
-- Supprime l'ancienne version et recrée proprement

-- ============================================
-- 0️⃣ NETTOYAGE COMPLET
-- ============================================

-- Supprimer les policies existantes
DROP POLICY IF EXISTS "Users can view interventions of their organizations" ON interventions;
DROP POLICY IF EXISTS "Managers can create interventions" ON interventions;
DROP POLICY IF EXISTS "Managers can update interventions" ON interventions;
DROP POLICY IF EXISTS "Admins can delete interventions" ON interventions;

-- Supprimer le trigger
DROP TRIGGER IF EXISTS trigger_interventions_updated_at ON interventions;
DROP FUNCTION IF EXISTS update_interventions_updated_at();

-- Supprimer la table
DROP TABLE IF EXISTS interventions CASCADE;

-- ============================================
-- 1️⃣ CRÉER LA TABLE
-- ============================================

CREATE TABLE interventions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID, -- ID de l'organisation
  
  -- Références (IDs stockés comme UUID)
  vehicule_id UUID,  -- ID du véhicule
  client_id UUID,    -- ID du client
  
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
  
  -- Informations en texte (pour affichage rapide)
  vehicule_immatriculation TEXT,
  client_nom TEXT,
  
  -- Métadonnées
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID
);

-- ============================================
-- 2️⃣ INDEX POUR PERFORMANCE
-- ============================================

CREATE INDEX idx_interventions_organization ON interventions(organization_id);
CREATE INDEX idx_interventions_vehicule ON interventions(vehicule_id);
CREATE INDEX idx_interventions_client ON interventions(client_id);
CREATE INDEX idx_interventions_statut ON interventions(statut);
CREATE INDEX idx_interventions_type ON interventions(type);
CREATE INDEX idx_interventions_date_debut ON interventions(date_debut);

-- ============================================
-- 3️⃣ RLS POLICIES
-- ============================================

ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;

-- SELECT : Membres de l'organisation + Admins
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

CREATE FUNCTION update_interventions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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
  '✅ COLONNES' as resultat,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'interventions'
ORDER BY ordinal_position;

SELECT 
  '✅ RLS POLICIES' as resultat,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename = 'interventions';

SELECT 
  '✅ INDEX CRÉÉS' as resultat,
  COUNT(*) as nb_index
FROM pg_indexes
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
  RAISE NOTICE '📋 Colonnes principales :';
  RAISE NOTICE '   - id, organization_id';
  RAISE NOTICE '   - vehicule_id, client_id';
  RAISE NOTICE '   - type, description, statut';
  RAISE NOTICE '   - pieces_requises, prix_pieces';
  RAISE NOTICE '   - technicien, carrossier';
  RAISE NOTICE '';
  RAISE NOTICE '✅ 4 RLS policies créées';
  RAISE NOTICE '✅ 6 index créés';
  RAISE NOTICE '✅ Trigger updated_at actif';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Prêt à remplacer les données fictives !';
  RAISE NOTICE '========================================';
END $$;
