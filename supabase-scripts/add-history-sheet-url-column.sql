-- ====================================
-- SCRIPT: Ajout colonne history_sheet_url à la table vehicles
-- Description: Stocke l'URL du Google Sheet pour l'historique des interventions
-- ====================================

-- Ajouter la colonne history_sheet_url si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'vehicles' 
    AND column_name = 'history_sheet_url'
  ) THEN
    ALTER TABLE public.vehicles 
    ADD COLUMN history_sheet_url TEXT;
    
    COMMENT ON COLUMN public.vehicles.history_sheet_url IS 'URL du Google Sheet pour l''historique des interventions du véhicule';
  END IF;
END $$;
