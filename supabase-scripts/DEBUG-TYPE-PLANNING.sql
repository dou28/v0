-- ============================================
-- DEBUG COMPLET : Pourquoi "planning" devient "entreprise"
-- ============================================

-- 1. Vérifier la valeur par défaut actuelle
SELECT 
  'Valeur par défaut' AS check_type,
  column_default AS value
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name = 'type';

-- 2. Vérifier la contrainte CHECK
SELECT 
  'Contrainte CHECK' AS check_type,
  pg_get_constraintdef(oid) AS value
FROM pg_constraint
WHERE conname = 'organizations_type_check' 
  AND conrelid = 'organizations'::regclass;

-- 3. Vérifier les triggers BEFORE INSERT
SELECT 
  'Trigger BEFORE INSERT' AS check_type,
  tgname AS trigger_name,
  pg_get_triggerdef(oid) AS value
FROM pg_trigger
WHERE tgrelid = 'organizations'::regclass
  AND tgtype::int & 2 = 2  -- BEFORE trigger
  AND tgtype::int & 4 = 4  -- INSERT event
  AND NOT tgisinternal;

-- 4. Tester l'insertion directe avec type "planning"
DO $$
DECLARE
  test_id UUID;
  test_type TEXT;
  test_name TEXT := 'TEST PLANNING DEBUG ' || extract(epoch from now())::text;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'TEST INSERTION DIRECTE SQL';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Insérer directement avec type "planning"
  INSERT INTO organizations (name, type)
  VALUES (test_name, 'planning')
  RETURNING id, type INTO test_id, test_type;
  
  RAISE NOTICE '✅ Insertion SQL réussie';
  RAISE NOTICE '   ID: %', test_id;
  RAISE NOTICE '   Type retourné par RETURNING: %', test_type;
  
  -- Vérifier le type réellement enregistré
  SELECT type INTO test_type
  FROM organizations
  WHERE id = test_id;
  
  RAISE NOTICE '   Type lu depuis la DB: %', test_type;
  
  -- Afficher TOUS les champs de l'organisation
  RAISE NOTICE '';
  RAISE NOTICE '📋 Tous les champs de l''organisation créée:';
  FOR test_type IN 
    SELECT format('  %s = %s', 
      column_name,
      CASE column_name
        WHEN 'id' THEN test_id::text
        WHEN 'name' THEN test_name
        WHEN 'type' THEN (SELECT type FROM organizations WHERE id = test_id)
        WHEN 'created_at' THEN (SELECT created_at::text FROM organizations WHERE id = test_id)
        WHEN 'updated_at' THEN (SELECT updated_at::text FROM organizations WHERE id = test_id)
        WHEN 'created_by' THEN COALESCE((SELECT created_by::text FROM organizations WHERE id = test_id), 'NULL')
        WHEN 'is_deleted' THEN COALESCE((SELECT is_deleted::text FROM organizations WHERE id = test_id), 'NULL')
        WHEN 'status' THEN COALESCE((SELECT status FROM organizations WHERE id = test_id), 'NULL')
        ELSE 'N/A'
      END
    )
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'organizations'
      AND column_name IN ('id', 'name', 'type', 'created_at', 'updated_at', 'created_by', 'is_deleted', 'status')
    ORDER BY ordinal_position
  LOOP
    RAISE NOTICE '%', test_type;
  END LOOP;
  
  -- Nettoyer
  DELETE FROM organizations WHERE id = test_id;
  RAISE NOTICE '';
  RAISE NOTICE '🗑️ Organisation de test supprimée';
  
  -- Conclusion
  SELECT type INTO test_type FROM organizations WHERE id = test_id;
  IF test_type IS NULL THEN
    RAISE NOTICE '';
    RAISE NOTICE '✅ Test terminé - Organisation supprimée';
  END IF;
END $$;

-- 5. Vérifier les dernières organisations créées
SELECT 
  'Dernières organisations' AS check_type,
  name,
  type,
  created_at
FROM organizations
ORDER BY created_at DESC
LIMIT 10;
