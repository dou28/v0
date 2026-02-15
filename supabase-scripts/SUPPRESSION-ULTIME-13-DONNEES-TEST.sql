-- ============================================================================
-- SUPPRESSION ULTIME - 13 données de test restantes (contourne TOUT)
-- ============================================================================
-- Ce script supprime TOUTES les données de test avec patterns ultra-larges
-- S'exécute avec les permissions du rôle postgres (contourne RLS complètement)
-- ============================================================================

-- IMPORTANT: Ce script doit être exécuté dans Supabase SQL Editor avec le rôle postgres
-- Il contourne toutes les politiques RLS et supprime même les données protégées

-- 1. LISTER toutes les données de test AVANT suppression (diagnostic complet)
SELECT 
  'ORGANISATIONS AVANT SUPPRESSION' AS type,
  id,
  name,
  created_at,
  CASE 
    WHEN name ILIKE '%TEST%' THEN 'Détecté par ILIKE'
    WHEN UPPER(name) LIKE '%TEST%' THEN 'Détecté par UPPER'
    WHEN LOWER(name) LIKE '%test%' THEN 'Détecté par LOWER'
    WHEN name ~* 'test' THEN 'Détecté par regex'
    ELSE 'Non détecté'
  END AS detection_method
FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'
   OR name LIKE '%Test%'
   OR name LIKE '%test%'
ORDER BY created_at DESC;

SELECT 
  'NOTES AVANT SUPPRESSION' AS type,
  id,
  title,
  organization_id,
  created_at,
  CASE 
    WHEN title ILIKE '%TEST%' THEN 'Détecté par ILIKE'
    WHEN UPPER(title) LIKE '%TEST%' THEN 'Détecté par UPPER'
    WHEN LOWER(title) LIKE '%test%' THEN 'Détecté par LOWER'
    WHEN title ~* 'test' THEN 'Détecté par regex'
    ELSE 'Non détecté'
  END AS detection_method
FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'
   OR title LIKE '%Test%'
   OR title LIKE '%test%'
ORDER BY created_at DESC;

SELECT 
  'VÉHICULES AVANT SUPPRESSION' AS type,
  id,
  immatriculation,
  organization_id,
  created_at,
  CASE 
    WHEN immatriculation ILIKE '%TEST%' THEN 'Détecté par ILIKE'
    WHEN UPPER(immatriculation) LIKE '%TEST%' THEN 'Détecté par UPPER'
    WHEN LOWER(immatriculation) LIKE '%test%' THEN 'Détecté par LOWER'
    WHEN immatriculation ~* 'test' THEN 'Détecté par regex'
    ELSE 'Non détecté'
  END AS detection_method
FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test'
   OR immatriculation LIKE '%Test%'
   OR immatriculation LIKE '%test%'
ORDER BY created_at DESC;

-- 2. SUPPRIMER les membres des organisations de test (en premier - CRITIQUE)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR UPPER(name) LIKE '%TEST%'
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test'
     OR name LIKE '%Test%'
     OR name LIKE '%test%'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 3. SUPPRIMER les organisations de test (patterns ultra-larges)
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'
   OR name LIKE '%Test%'
   OR name LIKE '%test%'
   OR name SIMILAR TO '%[Tt][Ee][Ss][Tt]%'; -- Pattern SIMILAR TO pour casse mixte

-- 4. SUPPRIMER les notes de test (patterns ultra-larges)
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'
   OR title LIKE '%Test%'
   OR title LIKE '%test%'
   OR title SIMILAR TO '%[Tt][Ee][Ss][Tt]%'; -- Pattern SIMILAR TO pour casse mixte

-- 5. SUPPRIMER les véhicules de test (patterns ultra-larges)
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test'
   OR immatriculation LIKE '%Test%'
   OR immatriculation LIKE '%test%'
   OR immatriculation SIMILAR TO '%[Tt][Ee][Ss][Tt]%'; -- Pattern SIMILAR TO pour casse mixte

-- 6. Vérification finale avec comptage détaillé
DO $$
DECLARE
  org_count_ilike INTEGER;
  org_count_upper INTEGER;
  org_count_lower INTEGER;
  org_count_regex INTEGER;
  org_count_total INTEGER;
  note_count_ilike INTEGER;
  note_count_upper INTEGER;
  note_count_lower INTEGER;
  note_count_regex INTEGER;
  note_count_total INTEGER;
  vehicle_count_ilike INTEGER;
  vehicle_count_upper INTEGER;
  vehicle_count_lower INTEGER;
  vehicle_count_regex INTEGER;
  vehicle_count_total INTEGER;
BEGIN
  -- Compter organisations avec différentes méthodes
  SELECT COUNT(*) INTO org_count_ilike FROM organizations WHERE name ILIKE '%TEST%';
  SELECT COUNT(*) INTO org_count_upper FROM organizations WHERE UPPER(name) LIKE '%TEST%';
  SELECT COUNT(*) INTO org_count_lower FROM organizations WHERE LOWER(name) LIKE '%test%';
  SELECT COUNT(*) INTO org_count_regex FROM organizations WHERE name ~* 'test';
  SELECT COUNT(*) INTO org_count_total FROM organizations 
    WHERE name ILIKE '%TEST%' OR UPPER(name) LIKE '%TEST%' OR LOWER(name) LIKE '%test%' OR name ~* 'test';
  
  -- Compter notes avec différentes méthodes
  SELECT COUNT(*) INTO note_count_ilike FROM notes WHERE title ILIKE '%TEST%';
  SELECT COUNT(*) INTO note_count_upper FROM notes WHERE UPPER(title) LIKE '%TEST%';
  SELECT COUNT(*) INTO note_count_lower FROM notes WHERE LOWER(title) LIKE '%test%';
  SELECT COUNT(*) INTO note_count_regex FROM notes WHERE title ~* 'test';
  SELECT COUNT(*) INTO note_count_total FROM notes 
    WHERE title ILIKE '%TEST%' OR UPPER(title) LIKE '%TEST%' OR LOWER(title) LIKE '%test%' OR title ~* 'test';
  
  -- Compter véhicules avec différentes méthodes
  SELECT COUNT(*) INTO vehicle_count_ilike FROM vehicles WHERE immatriculation ILIKE '%TEST%';
  SELECT COUNT(*) INTO vehicle_count_upper FROM vehicles WHERE UPPER(immatriculation) LIKE '%TEST%';
  SELECT COUNT(*) INTO vehicle_count_lower FROM vehicles WHERE LOWER(immatriculation) LIKE '%test%';
  SELECT COUNT(*) INTO vehicle_count_regex FROM vehicles WHERE immatriculation ~* 'test';
  SELECT COUNT(*) INTO vehicle_count_total FROM vehicles 
    WHERE immatriculation ILIKE '%TEST%' OR UPPER(immatriculation) LIKE '%TEST%' OR LOWER(immatriculation) LIKE '%test%' OR immatriculation ~* 'test';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ SUPPRESSION ULTIME TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes (détail par méthode):';
  RAISE NOTICE E'\n   ORGANISATIONS:';
  RAISE NOTICE '      - ILIKE: %', org_count_ilike;
  RAISE NOTICE '      - UPPER: %', org_count_upper;
  RAISE NOTICE '      - LOWER: %', org_count_lower;
  RAISE NOTICE '      - Regex: %', org_count_regex;
  RAISE NOTICE '      - TOTAL: %', org_count_total;
  RAISE NOTICE E'\n   NOTES:';
  RAISE NOTICE '      - ILIKE: %', note_count_ilike;
  RAISE NOTICE '      - UPPER: %', note_count_upper;
  RAISE NOTICE '      - LOWER: %', note_count_lower;
  RAISE NOTICE '      - Regex: %', note_count_regex;
  RAISE NOTICE '      - TOTAL: %', note_count_total;
  RAISE NOTICE E'\n   VÉHICULES:';
  RAISE NOTICE '      - ILIKE: %', vehicle_count_ilike;
  RAISE NOTICE '      - UPPER: %', vehicle_count_upper;
  RAISE NOTICE '      - LOWER: %', vehicle_count_lower;
  RAISE NOTICE '      - Regex: %', vehicle_count_regex;
  RAISE NOTICE '      - TOTAL: %', vehicle_count_total;
  
  IF org_count_total = 0 AND note_count_total = 0 AND vehicle_count_total = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
    RAISE NOTICE '   Rafraîchissez le DiagnosticCenter (F5) pour voir le résultat.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count_total + note_count_total + vehicle_count_total);
    RAISE WARNING '   Consultez les résultats ci-dessus pour voir les données listées avant suppression.';
    RAISE WARNING '   Si des données persistent, elles peuvent avoir des noms qui ne contiennent pas "TEST" littéralement.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
