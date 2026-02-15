-- Ajout des colonnes manquantes à la table interventions
-- date: Date de l'intervention (actuellement on utilise created_at mais ce n'est pas la même chose)
-- remarques: Remarques sur l'intervention
-- kilometrage: Kilométrage au moment de l'intervention

ALTER TABLE interventions
ADD COLUMN IF NOT EXISTS date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS remarques TEXT,
ADD COLUMN IF NOT EXISTS kilometrage INTEGER;

-- Migrer les données existantes: copier created_at vers date si date est null
UPDATE interventions
SET date = created_at
WHERE date IS NULL;

-- Créer un index sur la date pour les requêtes de tri
CREATE INDEX IF NOT EXISTS idx_interventions_date ON interventions(date);

COMMENT ON COLUMN interventions.date IS 'Date de l''intervention (peut être différente de created_at)';
COMMENT ON COLUMN interventions.remarques IS 'Remarques et observations sur l''intervention';
COMMENT ON COLUMN interventions.kilometrage IS 'Kilométrage du véhicule au moment de l''intervention';
