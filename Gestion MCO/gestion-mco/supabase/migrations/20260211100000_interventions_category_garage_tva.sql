-- Catégorie d'intervention (entretien, mécanique, freinage, etc.) et garage pour Scanner Facture + Rapport TVA
-- Règle métier : category utilisé pour la timeline avec icônes ; garage_name extrait par IA du scan facture.

ALTER TABLE interventions
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS garage_name TEXT,
  ADD COLUMN IF NOT EXISTS amount_ht NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS tva_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS facture_document_path TEXT;

-- Contrainte : catégories autorisées (alignées avec l'IA Scanner Facture)
ALTER TABLE interventions DROP CONSTRAINT IF EXISTS interventions_category_check;
ALTER TABLE interventions
  ADD CONSTRAINT interventions_category_check
  CHECK (category IS NULL OR category IN (
    'entretien', 'reparation', 'pneus', 'controle_technique',
    'mecanique', 'freinage', 'liaison_au_sol', 'electronique', 'carrosserie', 'autre'
  ));

COMMENT ON COLUMN interventions.category IS 'Catégorie de la prestation : entretien, mecanique, freinage, liaison_au_sol, electronique, carrosserie, reparation, pneus, controle_technique, autre';
COMMENT ON COLUMN interventions.garage_name IS 'Nom du garage / enseigne (extrait de la facture)';
COMMENT ON COLUMN interventions.amount_ht IS 'Montant HT (€) pour rapport TVA';
COMMENT ON COLUMN interventions.tva_amount IS 'Montant TVA (€) pour rapport TVA';
COMMENT ON COLUMN interventions.facture_document_path IS 'Chemin Storage du document facture lié (bucket documents)';

CREATE INDEX IF NOT EXISTS idx_interventions_category ON interventions(category) WHERE category IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_interventions_garage_name ON interventions(garage_name) WHERE garage_name IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_interventions_date_month ON interventions((date_trunc('month', date))) WHERE date IS NOT NULL;
