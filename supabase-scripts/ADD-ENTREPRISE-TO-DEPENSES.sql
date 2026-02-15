-- ====================================
-- AJOUTER LA COLONNE "entreprise" À depenses_sci
-- ====================================

-- Ajouter la colonne entreprise
ALTER TABLE depenses_sci 
ADD COLUMN IF NOT EXISTS entreprise VARCHAR(255);

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_depenses_sci_entreprise ON depenses_sci(entreprise);

-- ✅ TERMINÉ !
