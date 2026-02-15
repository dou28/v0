-- ============================================
-- DIAGNOSTIC COMPLET : Pourquoi "planning" devient "entreprise"
-- ============================================

-- 1. Vérifier la valeur par défaut actuelle
DO $$
DECLARE
  default_val TEXT;
BEGIN
  SELECT column_default INTO default_val
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'organizations'
    AND column_name = 'type';
  
  IF default_val IS NULL THEN
    RAISE NOTICE '✅ Aucune valeur par défaut sur la colonne type';
  ELSE
    RAISE WARNING '⚠️ Valeur par défaut trouvée: %', default_val;
  END IF;
END $$;

-- 2. Vérifier la contrainte CHECK
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'organizations'::regclass
  AND conname LIKE '%type%';

-- 3. Vérifier tous les triggers sur organizations
SELECT 
  tgname AS trigger_name,
  CASE 
    WHEN tgtype::int & 2 = 2 THEN 'BEFORE'
    ELSE 'AFTER'
  END AS trigger_timing,
  CASE 
    WHEN tgtype::int & 4 = 4 THEN 'INSERT'
    WHEN tgtype::int & 8 = 8 THEN 'DELETE'
    WHEN tgtype::int & 16 = 16 THEN 'UPDATE'
    ELSE 'UNKNOWN'
  END AS trigger_event,
  pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'organizations'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 4. Vérifier les fonctions qui pourraient modifier le type
SELECT 
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND (
    p.proname LIKE '%organization%'
    OR pg_get_functiondef(p.oid) LIKE '%type%'
  )
  AND pg_get_functiondef(p.oid) LIKE '%organizations%'
ORDER BY p.proname;

-- 5. Tester l'insertion directe avec type "planning"
DO $$
DECLARE
  test_id UUID;
  test_type TEXT;
  test_name TEXT := 'TEST PLANNING ' || extract(epoch from now())::text;
  org_rec RECORD;
  col_name TEXT;
  col_value TEXT;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'TEST INSERTION DIRECTE AVEC TYPE "planning"';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Insérer directement avec type "planning"
  INSERT INTO organizations (name, type, created_by)
  VALUES (test_name, 'planning', auth.uid())
  RETURNING id, type INTO test_id, test_type;
  
  RAISE NOTICE '✅ Insertion réussie';
  RAISE NOTICE '   ID: %', test_id;
  RAISE NOTICE '   Type retourné par RETURNING: %', test_type;
  
  -- Vérifier le type réellement enregistré
  SELECT type INTO test_type
  FROM organizations
  WHERE id = test_id;
  
  RAISE NOTICE '   Type lu depuis la DB: %', test_type;
  
  -- Vérifier tous les champs de l'organisation
  RAISE NOTICE '';
  RAISE NOTICE '📋 Tous les champs de l''organisation:';
  
  -- Récupérer l'organisation complète
  SELECT * INTO org_rec FROM organizations WHERE id = test_id;
  
  -- Afficher chaque champ
  FOR col_name IN 
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'organizations'
      AND column_name IN ('id', 'name', 'type', 'created_by', 'status', 'is_deleted')
    ORDER BY ordinal_position
  LOOP
    CASE col_name
      WHEN 'id' THEN col_value := org_rec.id::text;
      WHEN 'name' THEN col_value := org_rec.name;
      WHEN 'type' THEN col_value := org_rec.type;
      WHEN 'created_by' THEN col_value := COALESCE(org_rec.created_by::text, 'NULL');
      WHEN 'status' THEN col_value := COALESCE(org_rec.status, 'NULL');
      WHEN 'is_deleted' THEN col_value := COALESCE(org_rec.is_deleted::text, 'NULL');
      ELSE col_value := 'N/A';
    END CASE;
    RAISE NOTICE '  %: %', col_name, col_value;
  END LOOP;
  
  -- Nettoyer
  DELETE FROM organizations WHERE id = test_id;
  RAISE NOTICE '';
  RAISE NOTICE '🗑️ Organisation de test supprimée';
  
  -- Conclusion
  RAISE NOTICE '';
  SELECT type INTO test_type FROM organizations WHERE id = test_id;
  IF test_type IS NULL THEN
    RAISE NOTICE '✅ Test terminé - Organisation supprimée';
  END IF;
END $$;

-- 6. Vérifier s'il y a des règles (rules) sur la table
SELECT 
  rulename AS rule_name,
  pg_get_ruledef(oid) AS rule_definition
FROM pg_rewrite
WHERE ev_class = 'organizations'::regclass;

-- 7. Vérifier les dernières organisations créées et leur type
SELECT 
  id,
  name,
  type,
  created_at,
  created_by
FROM organizations
ORDER BY created_at DESC
LIMIT 5;
