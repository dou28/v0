-- =========================================
-- VÉRIFICATION COLONNES CRÉDIT
-- Date : 11 Janvier 2026
-- =========================================

-- Vérifier si les colonnes crédit existent
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND (column_name LIKE 'credit%' OR column_name LIKE '%credit%')
ORDER BY ordinal_position;

-- Si aucune colonne n'apparaît ci-dessus, exécutez ce qui suit :

-- Ajouter les colonnes si elles n'existent pas
DO $$
BEGIN
  -- Vérifier et ajouter has_credit
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'has_credit'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN has_credit BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '✅ Colonne has_credit ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne has_credit existe déjà';
  END IF;

  -- Vérifier et ajouter credit_type
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_type'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_type TEXT;
    ALTER TABLE vehicles ADD CONSTRAINT credit_type_check CHECK (credit_type IN ('Crédit Classique', 'Crédit-bail'));
    RAISE NOTICE '✅ Colonne credit_type ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_type existe déjà';
  END IF;

  -- Vérifier et ajouter credit_amount
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_amount'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_amount NUMERIC(10, 2);
    RAISE NOTICE '✅ Colonne credit_amount ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_amount existe déjà';
  END IF;

  -- Vérifier et ajouter credit_monthly_payment
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_monthly_payment'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_monthly_payment NUMERIC(10, 2);
    RAISE NOTICE '✅ Colonne credit_monthly_payment ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_monthly_payment existe déjà';
  END IF;

  -- Vérifier et ajouter credit_start_date
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_start_date'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_start_date DATE;
    RAISE NOTICE '✅ Colonne credit_start_date ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_start_date existe déjà';
  END IF;

  -- Vérifier et ajouter credit_end_date
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_end_date'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_end_date DATE;
    RAISE NOTICE '✅ Colonne credit_end_date ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_end_date existe déjà';
  END IF;

  -- Vérifier et ajouter credit_bank
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'credit_bank'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN credit_bank TEXT;
    RAISE NOTICE '✅ Colonne credit_bank ajoutée';
  ELSE
    RAISE NOTICE '⏭️  Colonne credit_bank existe déjà';
  END IF;
END $$;

-- Vérification finale
SELECT 
  '✅ RÉSULTAT FINAL' as info,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND (column_name LIKE '%credit%')
ORDER BY column_name;

SELECT '✅ VÉRIFICATION TERMINÉE' as status;
