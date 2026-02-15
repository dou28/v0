-- ============================================================================
-- VÉRIFICATION - Données de test dans la base
-- ============================================================================
-- Ce script vérifie les noms exacts des données de test pour comprendre
-- pourquoi elles ne sont pas détectées par la fonction cleanup_test_data()
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Ouvrez Supabase Dashboard → SQL Editor
-- 2. Copiez-collez TOUT ce fichier
-- 3. Cliquez sur "Run"
-- ============================================================================

-- 1. Vérifier les organisations de test
SELECT 
  'ORGANISATIONS' AS type,
  id,
  name,
  created_at,
  CASE 
    WHEN name ILIKE 'TEST_%' THEN '✅ Détecté (TEST_%)'
    WHEN name ILIKE 'TEST_PERMISSIONS_%' THEN '✅ Détecté (TEST_PERMISSIONS_%)'
    WHEN name ILIKE 'TEST_DIAGNOSTIC_%' THEN '✅ Détecté (TEST_DIAGNOSTIC_%)'
    WHEN name ILIKE 'TEST_TEMP_ORG_%' THEN '✅ Détecté (TEST_TEMP_ORG_%)'
    WHEN name ILIKE 'TEST_PERMISSION_CHECK_%' THEN '✅ Détecté (TEST_PERMISSION_CHECK_%)'
    WHEN name ILIKE '%TEST%' THEN '⚠️ Contient TEST mais pattern différent'
    ELSE '❌ Non détecté'
  END AS statut_detection
FROM organizations 
WHERE name ILIKE '%TEST%' 
   OR name ILIKE '%test%'
ORDER BY created_at DESC;

-- 2. Vérifier les notes de test
SELECT 
  'NOTES' AS type,
  id,
  title AS name,
  organization_id,
  created_at,
  CASE 
    WHEN title ILIKE 'TEST_%' THEN '✅ Détecté (TEST_%)'
    WHEN title ILIKE 'TEST_DELETE_%' THEN '✅ Détecté (TEST_DELETE_%)'
    WHEN title ILIKE 'TEST_DIAGNOSTIC_%' THEN '✅ Détecté (TEST_DIAGNOSTIC_%)'
    WHEN title ILIKE '%TEST%' THEN '⚠️ Contient TEST mais pattern différent'
    ELSE '❌ Non détecté'
  END AS statut_detection
FROM notes 
WHERE title ILIKE '%TEST%' 
   OR title ILIKE '%test%'
ORDER BY created_at DESC;

-- 3. Vérifier les véhicules de test
SELECT 
  'VÉHICULES' AS type,
  id,
  immatriculation AS name,
  organization_id,
  created_at,
  CASE 
    WHEN immatriculation ILIKE 'TEST_%' THEN '✅ Détecté (TEST_%)'
    WHEN immatriculation ILIKE 'TEST_TEMP_%' THEN '✅ Détecté (TEST_TEMP_%)'
    WHEN immatriculation ILIKE 'TEST_TEMP_MODIFIED_%' THEN '✅ Détecté (TEST_TEMP_MODIFIED_%)'
    WHEN immatriculation ILIKE '%TEST%' THEN '⚠️ Contient TEST mais pattern différent'
    ELSE '❌ Non détecté'
  END AS statut_detection
FROM vehicles 
WHERE immatriculation ILIKE '%TEST%' 
   OR immatriculation ILIKE '%test%'
ORDER BY created_at DESC;

-- 4. Résumé avec comptage
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  org_detected INTEGER;
  note_detected INTEGER;
  vehicle_detected INTEGER;
BEGIN
  -- Compter toutes les organisations contenant TEST
  SELECT COUNT(*) INTO org_count
  FROM organizations 
  WHERE name ILIKE '%TEST%' OR name ILIKE '%test%';
  
  -- Compter les organisations détectées par les patterns
  SELECT COUNT(*) INTO org_detected
  FROM organizations 
  WHERE name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR name ILIKE 'TEST_TEMP_ORG_%'
     OR name ILIKE 'TEST_PERMISSION_CHECK_%';
  
  -- Compter toutes les notes contenant TEST
  SELECT COUNT(*) INTO note_count
  FROM notes 
  WHERE title ILIKE '%TEST%' OR title ILIKE '%test%';
  
  -- Compter les notes détectées par les patterns
  SELECT COUNT(*) INTO note_detected
  FROM notes 
  WHERE title ILIKE 'TEST_%'
     OR title ILIKE 'TEST_DELETE_%'
     OR title ILIKE 'TEST_DIAGNOSTIC_%';
  
  -- Compter tous les véhicules contenant TEST
  SELECT COUNT(*) INTO vehicle_count
  FROM vehicles 
  WHERE immatriculation ILIKE '%TEST%' OR immatriculation ILIKE '%test%';
  
  -- Compter les véhicules détectés par les patterns
  SELECT COUNT(*) INTO vehicle_detected
  FROM vehicles 
  WHERE immatriculation ILIKE 'TEST_%'
     OR immatriculation ILIKE 'TEST_TEMP_%'
     OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 RÉSUMÉ DES DONNÉES DE TEST';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📋 Organisations:';
  RAISE NOTICE '   - Total contenant TEST: %', org_count;
  RAISE NOTICE '   - Détectées par patterns: %', org_detected;
  IF org_count > org_detected THEN
    RAISE WARNING '   ⚠️ % organisation(s) non détectée(s) par les patterns', (org_count - org_detected);
  END IF;
  
  RAISE NOTICE E'\n📋 Notes:';
  RAISE NOTICE '   - Total contenant TEST: %', note_count;
  RAISE NOTICE '   - Détectées par patterns: %', note_detected;
  IF note_count > note_detected THEN
    RAISE WARNING '   ⚠️ % note(s) non détectée(s) par les patterns', (note_count - note_detected);
  END IF;
  
  RAISE NOTICE E'\n📋 Véhicules:';
  RAISE NOTICE '   - Total contenant TEST: %', vehicle_count;
  RAISE NOTICE '   - Détectés par patterns: %', vehicle_detected;
  IF vehicle_count > vehicle_detected THEN
    RAISE WARNING '   ⚠️ % véhicule(s) non détecté(s) par les patterns', (vehicle_count - vehicle_detected);
  END IF;
  
  RAISE NOTICE E'\n💡 SOLUTION:';
  IF org_count > org_detected OR note_count > note_detected OR vehicle_count > vehicle_detected THEN
    RAISE NOTICE '   Certaines données ne correspondent pas aux patterns attendus.';
    RAISE NOTICE '   Consultez les résultats ci-dessus pour voir les noms exacts.';
    RAISE NOTICE '   Supprimez-les manuellement ou modifiez la fonction RPC.';
  ELSE
    RAISE NOTICE '   Toutes les données de test correspondent aux patterns.';
    RAISE NOTICE '   Si cleaned = 0, les données ont peut-être déjà été supprimées.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
