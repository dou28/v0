-- ============================================
-- SUPPRIMER LA VALEUR PAR DÉFAUT DE LA COLONNE TYPE
-- ============================================
-- Si la colonne type a une valeur par défaut, elle peut écraser le type sélectionné

-- 1. Vérifier la valeur par défaut actuelle
SELECT 
  column_name,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name = 'type';

-- 2. Supprimer la valeur par défaut si elle existe
DO $$
BEGIN
  -- Vérifier si une valeur par défaut existe avant de la supprimer
  IF EXISTS (
    SELECT 1 
    FROM pg_attribute a
    JOIN pg_class c ON a.attrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    LEFT JOIN pg_attrdef ad ON a.attrelid = ad.adrelid AND a.attnum = ad.adnum
    WHERE n.nspname = 'public'
      AND c.relname = 'organizations'
      AND a.attname = 'type'
      AND ad.adbin IS NOT NULL
      AND NOT a.attisdropped
  ) THEN
    ALTER TABLE organizations ALTER COLUMN type DROP DEFAULT;
    RAISE NOTICE '✅ Valeur par défaut supprimée de la colonne type';
  ELSE
    RAISE NOTICE 'ℹ️ Aucune valeur par défaut trouvée sur la colonne type';
  END IF;
END $$;

-- 3. Vérifier que la valeur par défaut a été supprimée
SELECT 
  column_name,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name = 'type';

-- 4. S'assurer que la contrainte CHECK accepte "planning"
DO $$
BEGIN
  -- Supprimer l'ancienne contrainte si elle existe
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'organizations_type_check' 
    AND conrelid = 'organizations'::regclass
  ) THEN
    ALTER TABLE organizations DROP CONSTRAINT organizations_type_check;
  END IF;
  
  -- Ajouter la nouvelle contrainte avec "planning"
  ALTER TABLE organizations 
  ADD CONSTRAINT organizations_type_check 
  CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning'));
  
  RAISE NOTICE '✅ Contrainte CHECK mise à jour avec "planning"';
END $$;

-- 5. Tester l'insertion avec type "planning"
DO $$
DECLARE
  test_id UUID;
  test_type TEXT;
BEGIN
  -- Insérer une organisation de test
  INSERT INTO organizations (name, type)
  VALUES ('TEST PLANNING TYPE', 'planning')
  RETURNING id, type INTO test_id, test_type;
  
  RAISE NOTICE '✅ Test insertion réussie';
  RAISE NOTICE '   Type inséré: %', test_type;
  
  -- Vérifier le type réellement enregistré
  SELECT type INTO test_type
  FROM organizations
  WHERE id = test_id;
  
  RAISE NOTICE '   Type enregistré: %', test_type;
  
  -- Nettoyer
  DELETE FROM organizations WHERE id = test_id;
  
  IF test_type = 'planning' THEN
    RAISE NOTICE '✅ SUCCÈS : Le type "planning" est correctement enregistré !';
  ELSE
    RAISE WARNING '❌ ÉCHEC : Le type a été modifié en "%"', test_type;
  END IF;
END $$;
