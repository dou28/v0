-- Ajout des champs financiers Montant HT et TVA pour les crédits
ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS credit_amount_ht NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS credit_tva NUMERIC(12, 2);

COMMENT ON COLUMN vehicles.credit_amount_ht IS 'Montant hors taxes du crédit (€)';
COMMENT ON COLUMN vehicles.credit_tva IS 'TVA récupérable du crédit (€) - Crédit-bail uniquement';
