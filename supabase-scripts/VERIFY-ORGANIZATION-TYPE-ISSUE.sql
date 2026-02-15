-- ============================================
-- DIAGNOSTIC : Vérifier pourquoi le type "planning" devient "entreprise"
-- ============================================

-- 1. Vérifier la structure de la table organizations
SELECT 
  column_name,
  data_type,
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name = 'type';

-- 2. Vérifier la contrainte CHECK actuelle
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'organizations'::regclass
  AND conname LIKE '%type%';

-- 3. Vérifier s'il y a des triggers BEFORE INSERT qui modifient le type
SELECT 
  tgname AS trigger_name,
  pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'organizations'::regclass
  AND tgtype::int & 2 = 2  -- BEFORE trigger
ORDER BY tgname;

-- 4. Tester l'insertion d'une organisation avec type "planning"
DO $$
DECLARE
  test_org_id UUID;
  inserted_type TEXT;
BEGIN
  -- Insérer une organisation de test avec type "planning"
  INSERT INTO organizations (name, type, created_by)
  VALUES ('TEST PLANNING', 'planning', auth.uid())
  RETURNING id, type INTO test_org_id, inserted_type;
  
  RAISE NOTICE '✅ Organisation de test créée';
  RAISE NOTICE '   ID: %', test_org_id;
  RAISE NOTICE '   Type inséré: %', inserted_type;
  
  -- Vérifier le type réellement enregistré
  SELECT type INTO inserted_type
  FROM organizations
  WHERE id = test_org_id;
  
  RAISE NOTICE '   Type enregistré dans la DB: %', inserted_type;
  
  -- Supprimer l'organisation de test
  DELETE FROM organizations WHERE id = test_org_id;
  RAISE NOTICE '   Organisation de test supprimée';
  
  IF inserted_type = 'planning' THEN
    RAISE NOTICE '✅ Le type "planning" est correctement accepté !';
  ELSE
    RAISE WARNING '⚠️ Le type a été modifié de "planning" à "%"', inserted_type;
  END IF;
END $$;

-- 5. Vérifier les valeurs par défaut sur la colonne type
SELECT 
  n.nspname AS schema_name,
  c.relname AS table_name,
  a.attname AS column_name,
  pg_get_expr(ad.adbin, ad.adrelid) AS default_value
FROM pg_attribute a
JOIN pg_class c ON a.attrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
LEFT JOIN pg_attrdef ad ON a.attrelid = ad.adrelid AND a.attnum = ad.adnum
WHERE n.nspname = 'public'
  AND c.relname = 'organizations'
  AND a.attname = 'type'
  AND NOT a.attisdropped;
