-- Ajout derniere_vidange_km pour mettre à jour depuis les interventions type vidange
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS derniere_vidange_km INTEGER;
