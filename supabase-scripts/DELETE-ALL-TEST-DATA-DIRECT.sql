-- ============================================================================
-- SUPPRESSION DIRECTE - Toutes les données de test
-- ============================================================================
-- Ce script supprime DIRECTEMENT toutes les données contenant "TEST"
-- Exécutez ce script dans Supabase SQL Editor
-- ============================================================================

-- 1. Lister d'abord toutes les données de test pour diagnostic
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  member_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations WHERE name ILIKE '%TEST%';
  SELECT COUNT(*) INTO note_count FROM notes WHERE title ILIKE '%TEST%';
  SELECT COUNT(*) INTO vehicle_count FROM vehicles WHERE immatriculation ILIKE '%TEST%';
  SELECT COUNT(*) INTO member_count FROM organization_members 
    WHERE organization_id IN (SELECT id FROM organizations WHERE name ILIKE '%TEST%');
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 DONNÉES DE TEST DÉTECTÉES AVANT SUPPRESSION';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - Membres: %', member_count;
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;

-- 2. Afficher les noms exacts des organisations de test
SELECT 
  'ORGANISATIONS DE TEST' AS type,
  id,
  name,
  created_at
FROM organizations
WHERE name ILIKE '%TEST%'
ORDER BY created_at DESC;

-- 3. Afficher les noms exacts des notes de test
SELECT 
  'NOTES DE TEST' AS type,
  id,
  title,
  organization_id,
  created_at
FROM notes
WHERE title ILIKE '%TEST%'
ORDER BY created_at DESC;

-- 4. SUPPRIMER les membres des organisations de test (en premier pour éviter les contraintes)
DELETE FROM organization_members
WHERE organization_id IN (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR name ILIKE 'TEST_TEMP_ORG_%'
     OR name ILIKE 'TEST_PERMISSION_CHECK_%'
     OR LOWER(name) = 'test'
);

-- 5. SUPPRIMER les organisations de test
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%'
   OR LOWER(name) = 'test';

-- 6. SUPPRIMER les notes de test
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST_%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR LOWER(title) LIKE '%test%';

-- 7. SUPPRIMER les véhicules de test
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR immatriculation ILIKE 'TEST_%'
   OR immatriculation ILIKE 'TEST_TEMP_%'
   OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%';

-- 8. SUPPRIMER les clients de test
DELETE FROM clients
WHERE nom ILIKE '%TEST%'
   OR nom ILIKE 'Test_%'
   OR LOWER(nom) LIKE '%test%';

-- 9. SUPPRIMER les chauffeurs de test
DELETE FROM drivers
WHERE nom ILIKE '%TEST%'
   OR prenom ILIKE '%TEST%'
   OR nom ILIKE 'Test_%'
   OR prenom ILIKE 'Test_%';

-- 10. SUPPRIMER les interventions de test
DELETE FROM interventions
WHERE description ILIKE '%TEST%'
   OR type ILIKE '%TEST%'
   OR LOWER(description) LIKE '%test%';

-- 11. Vérification finale
DO $$
DECLARE
  org_count_after INTEGER;
  note_count_after INTEGER;
  vehicle_count_after INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count_after FROM organizations WHERE name ILIKE '%TEST%';
  SELECT COUNT(*) INTO note_count_after FROM notes WHERE title ILIKE '%TEST%';
  SELECT COUNT(*) INTO vehicle_count_after FROM vehicles WHERE immatriculation ILIKE '%TEST%';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ SUPPRESSION TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count_after;
  RAISE NOTICE '   - Notes: %', note_count_after;
  RAISE NOTICE '   - Véhicules: %', vehicle_count_after;
  
  IF org_count_after = 0 AND note_count_after = 0 AND vehicle_count_after = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
  ELSE
    RAISE WARNING E'\n⚠️  Certaines données de test restent. Vérifiez les résultats ci-dessus.';
  END IF;
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;
