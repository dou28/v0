-- ============================================================================
-- DIAGNOSTIC COMPLET - 7 données de test restantes
-- ============================================================================
-- Ce script liste TOUTES les données de test avec leurs détails complets
-- pour identifier pourquoi elles ne sont pas supprimées
-- ============================================================================

-- 1. LISTER toutes les organisations de test avec détails complets
SELECT 
  'ORGANISATIONS DE TEST' AS type,
  id,
  name,
  created_at,
  CASE 
    WHEN name ILIKE '%TEST%' THEN '✅ Détecté par ILIKE'
    WHEN UPPER(name) LIKE '%TEST%' THEN '✅ Détecté par UPPER'
    WHEN LOWER(name) LIKE '%test%' THEN '✅ Détecté par LOWER'
    WHEN name ~* 'test' THEN '✅ Détecté par regex'
    WHEN name LIKE '%Test%' THEN '✅ Détecté par LIKE Test%'
    WHEN name LIKE '%test%' THEN '✅ Détecté par LIKE test%'
    ELSE '❌ NON DÉTECTÉ'
  END AS detection_status,
  LENGTH(name) AS name_length,
  SUBSTRING(name, 1, 50) AS name_preview
FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'
   OR name LIKE '%Test%'
   OR name LIKE '%test%'
ORDER BY created_at DESC;

-- 2. LISTER toutes les notes de test avec détails complets
SELECT 
  'NOTES DE TEST' AS type,
  id,
  title,
  organization_id,
  created_at,
  CASE 
    WHEN title ILIKE '%TEST%' THEN '✅ Détecté par ILIKE'
    WHEN UPPER(title) LIKE '%TEST%' THEN '✅ Détecté par UPPER'
    WHEN LOWER(title) LIKE '%test%' THEN '✅ Détecté par LOWER'
    WHEN title ~* 'test' THEN '✅ Détecté par regex'
    WHEN title LIKE '%Test%' THEN '✅ Détecté par LIKE Test%'
    WHEN title LIKE '%test%' THEN '✅ Détecté par LIKE test%'
    ELSE '❌ NON DÉTECTÉ'
  END AS detection_status,
  LENGTH(title) AS title_length,
  SUBSTRING(title, 1, 50) AS title_preview
FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'
   OR title LIKE '%Test%'
   OR title LIKE '%test%'
ORDER BY created_at DESC;

-- 3. LISTER tous les véhicules de test avec détails complets
SELECT 
  'VÉHICULES DE TEST' AS type,
  id,
  immatriculation,
  organization_id,
  created_at,
  CASE 
    WHEN immatriculation ILIKE '%TEST%' THEN '✅ Détecté par ILIKE'
    WHEN UPPER(immatriculation) LIKE '%TEST%' THEN '✅ Détecté par UPPER'
    WHEN LOWER(immatriculation) LIKE '%test%' THEN '✅ Détecté par LOWER'
    WHEN immatriculation ~* 'test' THEN '✅ Détecté par regex'
    WHEN immatriculation LIKE '%Test%' THEN '✅ Détecté par LIKE Test%'
    WHEN immatriculation LIKE '%test%' THEN '✅ Détecté par LIKE test%'
    ELSE '❌ NON DÉTECTÉ'
  END AS detection_status,
  LENGTH(immatriculation) AS immatriculation_length,
  SUBSTRING(immatriculation, 1, 50) AS immatriculation_preview
FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test'
   OR immatriculation LIKE '%Test%'
   OR immatriculation LIKE '%test%'
ORDER BY created_at DESC;

-- 4. COMPTER toutes les données de test
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count 
  FROM organizations 
  WHERE name ILIKE '%TEST%' 
     OR UPPER(name) LIKE '%TEST%' 
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test'
     OR name LIKE '%Test%'
     OR name LIKE '%test%';
     
  SELECT COUNT(*) INTO note_count 
  FROM notes 
  WHERE title ILIKE '%TEST%' 
     OR UPPER(title) LIKE '%TEST%' 
     OR LOWER(title) LIKE '%test%'
     OR title ~* 'test'
     OR title LIKE '%Test%'
     OR title LIKE '%test%';
     
  SELECT COUNT(*) INTO vehicle_count 
  FROM vehicles 
  WHERE immatriculation ILIKE '%TEST%' 
     OR UPPER(immatriculation) LIKE '%TEST%' 
     OR LOWER(immatriculation) LIKE '%test%'
     OR immatriculation ~* 'test'
     OR immatriculation LIKE '%Test%'
     OR immatriculation LIKE '%test%';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 DIAGNOSTIC COMPLET - 7 DONNÉES DE TEST';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Comptage par type:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - TOTAL: %', (org_count + note_count + vehicle_count);
  
  IF org_count + note_count + vehicle_count = 0 THEN
    RAISE NOTICE E'\n✅ AUCUNE DONNÉE DE TEST DÉTECTÉE !';
    RAISE NOTICE '   Le DiagnosticCenter devrait afficher 0 pollution.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test détectée(s)', (org_count + note_count + vehicle_count);
    RAISE WARNING '   Consultez les résultats ci-dessus pour voir les détails de chaque donnée.';
    RAISE WARNING '   Si le status est "NON DÉTECTÉ", le nom ne contient pas "TEST" littéralement.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
