-- ============================================================================
-- DIAGNOSTIC - Données de test restantes
-- ============================================================================
-- Ce script liste TOUTES les données contenant "TEST" pour comprendre pourquoi
-- elles ne sont pas supprimées par cleanup_test_data()
-- ============================================================================

-- 1. Organisations contenant "TEST"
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
  END AS detection_status
FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%'
ORDER BY created_at DESC;

-- 2. Notes contenant "TEST"
SELECT 
  'NOTES' AS type,
  id,
  title,
  organization_id,
  created_at,
  CASE 
    WHEN title ILIKE 'TEST_%' THEN '✅ Détecté (TEST_%)'
    WHEN title ILIKE 'TEST_DELETE_%' THEN '✅ Détecté (TEST_DELETE_%)'
    WHEN title ILIKE 'TEST_DIAGNOSTIC_%' THEN '✅ Détecté (TEST_DIAGNOSTIC_%)'
    WHEN title ILIKE '%TEST%' THEN '⚠️ Contient TEST mais pattern différent'
    ELSE '❌ Non détecté'
  END AS detection_status
FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST_%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
ORDER BY created_at DESC;

-- 3. Résumé
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count
  FROM organizations
  WHERE name ILIKE '%TEST%';
  
  SELECT COUNT(*) INTO note_count
  FROM notes
  WHERE title ILIKE '%TEST%';
  
  SELECT COUNT(*) INTO vehicle_count
  FROM vehicles
  WHERE immatriculation ILIKE '%TEST%';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 RÉSUMÉ DES DONNÉES DE TEST';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📋 Données contenant "TEST":';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE E'\n💡 Consultez les résultats ci-dessus pour voir les noms exacts';
  RAISE NOTICE '   et comprendre pourquoi elles ne sont pas détectées.';
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
