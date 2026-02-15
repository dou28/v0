-- =========================================
-- AJOUT COLONNES CRÉDIT - TABLE VEHICLES
-- Date : 11 Janvier 2026
-- =========================================

-- Ajouter les colonnes pour la gestion du crédit
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS has_credit BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS credit_type TEXT CHECK (credit_type IN ('Crédit Classique', 'Crédit-bail')),
ADD COLUMN IF NOT EXISTS credit_amount NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS credit_monthly_payment NUMERIC(10, 2),
ADD COLUMN IF NOT EXISTS credit_start_date DATE,
ADD COLUMN IF NOT EXISTS credit_end_date DATE,
ADD COLUMN IF NOT EXISTS credit_bank TEXT;

-- Ajouter des commentaires pour la documentation
COMMENT ON COLUMN vehicles.has_credit IS 'Indique si le véhicule a un crédit en cours';
COMMENT ON COLUMN vehicles.credit_type IS 'Type de crédit : Crédit Classique ou Crédit-bail';
COMMENT ON COLUMN vehicles.credit_amount IS 'Montant initial du crédit en euros';
COMMENT ON COLUMN vehicles.credit_monthly_payment IS 'Mensualité du crédit en euros';
COMMENT ON COLUMN vehicles.credit_start_date IS 'Date de début du crédit';
COMMENT ON COLUMN vehicles.credit_end_date IS 'Date de fin prévue du crédit';
COMMENT ON COLUMN vehicles.credit_bank IS 'Nom de la banque du crédit';

-- Créer un index pour améliorer les performances des recherches
CREATE INDEX IF NOT EXISTS idx_vehicles_has_credit ON vehicles(has_credit) WHERE has_credit = TRUE;

-- Vérifier que les colonnes ont bien été ajoutées
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name LIKE 'credit%' OR column_name = 'has_credit'
ORDER BY ordinal_position;

-- Message de succès
DO $$ BEGIN
  RAISE NOTICE '✅ Colonnes crédit ajoutées à la table vehicles';
  RAISE NOTICE 'Colonnes disponibles : has_credit, credit_type, credit_amount, credit_monthly_payment, credit_start_date, credit_end_date, credit_bank';
END $$;

SELECT '✅ COLONNES CRÉDIT AJOUTÉES AVEC SUCCÈS !' as status;
