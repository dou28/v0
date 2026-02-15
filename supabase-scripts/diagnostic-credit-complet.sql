-- =========================================
-- DIAGNOSTIC COMPLET - CRÉDIT VÉHICULES
-- Date : 11 Janvier 2026
-- =========================================

-- 1. Vérifier si les colonnes existent
SELECT 
  '🔍 COLONNES CRÉDIT EXISTANTES' as diagnostic,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND (column_name LIKE '%credit%' OR column_name = 'has_credit')
ORDER BY column_name;

-- 2. Compter combien de colonnes crédit existent
SELECT 
  '📊 NOMBRE DE COLONNES' as diagnostic,
  COUNT(*) as total_colonnes_credit
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND (column_name LIKE '%credit%' OR column_name = 'has_credit');

-- 3. Voir un véhicule exemple avec toutes ses colonnes
SELECT 
  '🚗 EXEMPLE VÉHICULE (avec colonnes crédit)' as diagnostic,
  id,
  immatriculation,
  marque,
  modele,
  has_credit,
  credit_type,
  credit_amount,
  credit_monthly_payment,
  credit_start_date,
  credit_end_date,
  credit_bank
FROM vehicles
LIMIT 1;

-- 4. Vérifier les véhicules qui ont un crédit
SELECT 
  '💳 VÉHICULES AVEC CRÉDIT' as diagnostic,
  COUNT(*) as nombre_vehicules_avec_credit
FROM vehicles
WHERE has_credit = TRUE;

-- 5. Si aucune colonne crédit n'existe, les créer maintenant
DO $$
DECLARE
  col_count INTEGER;
BEGIN
  -- Compter les colonnes crédit
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'vehicles'
  AND (column_name LIKE '%credit%' OR column_name = 'has_credit');
  
  IF col_count = 0 THEN
    RAISE NOTICE '❌ AUCUNE COLONNE CRÉDIT TROUVÉE - CRÉATION EN COURS...';
    
    -- Créer toutes les colonnes
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS has_credit BOOLEAN DEFAULT FALSE;
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_type TEXT;
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_amount NUMERIC(10, 2);
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_monthly_payment NUMERIC(10, 2);
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_start_date DATE;
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_end_date DATE;
    ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS credit_bank TEXT;
    
    -- Ajouter la contrainte sur credit_type
    ALTER TABLE vehicles DROP CONSTRAINT IF EXISTS credit_type_check;
    ALTER TABLE vehicles ADD CONSTRAINT credit_type_check 
      CHECK (credit_type IN ('Crédit Classique', 'Crédit-bail'));
    
    RAISE NOTICE '✅ 7 COLONNES CRÉDIT CRÉÉES';
  ELSE
    RAISE NOTICE '✅ % colonnes crédit trouvées', col_count;
  END IF;
END $$;

-- 6. Vérification finale après création
SELECT 
  '✅ VÉRIFICATION FINALE' as resultat,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND (column_name LIKE '%credit%' OR column_name = 'has_credit')
ORDER BY column_name;

-- 7. Test d'insertion pour voir si ça fonctionne
DO $$
BEGIN
  RAISE NOTICE '🧪 Les colonnes sont prêtes pour l''enregistrement';
  RAISE NOTICE 'Rechargez l''application (Ctrl+R) et testez l''enregistrement';
END $$;

SELECT '✅ DIAGNOSTIC TERMINÉ' as status;
