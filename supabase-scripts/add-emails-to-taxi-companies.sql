-- ✅ AJOUT COLONNE EMAILS À taxi_companies

-- 1. Ajouter la colonne emails si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'taxi_companies' AND column_name = 'emails'
  ) THEN
    ALTER TABLE taxi_companies 
    ADD COLUMN emails jsonb DEFAULT '[]'::jsonb;
    
    RAISE NOTICE '✅ Colonne emails ajoutée à taxi_companies';
  ELSE
    RAISE NOTICE 'ℹ️ Colonne emails existe déjà';
  END IF;
END $$;

-- 2. Vérification
SELECT 
  column_name as "Colonne",
  data_type as "Type",
  column_default as "Défaut"
FROM information_schema.columns
WHERE table_name = 'taxi_companies' 
  AND column_name = 'emails';
