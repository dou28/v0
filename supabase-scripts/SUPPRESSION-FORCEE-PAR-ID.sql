-- ============================================================================
-- SUPPRESSION FORCÉE PAR ID - Données de test restantes
-- ============================================================================
-- Ce script liste TOUTES les données de test et les supprime directement par ID
-- Contourne RLS en s'exécutant avec les permissions du rôle postgres
-- ============================================================================

-- 1. LISTER toutes les organisations de test avec leurs IDs
SELECT 
  'ORGANISATIONS À SUPPRIMER' AS action,
  id,
  name,
  created_at,
  created_by
FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%'
   OR LOWER(name) = 'test'
ORDER BY created_at DESC;

-- 2. LISTER toutes les notes de test avec leurs IDs
SELECT 
  'NOTES À SUPPRIMER' AS action,
  id,
  title,
  organization_id,
  created_at
FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST_%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR LOWER(title) LIKE '%test%'
ORDER BY created_at DESC;

-- 3. SUPPRIMER les membres des organisations de test (en premier)
-- Récupérer les IDs des organisations de test
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR name ILIKE 'TEST_TEMP_ORG_%'
     OR name ILIKE 'TEST_PERMISSION_CHECK_%'
     OR LOWER(name) = 'test'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 4. SUPPRIMER les organisations de test directement
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%'
   OR LOWER(name) = 'test';

-- 5. SUPPRIMER les notes de test directement
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST_%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR LOWER(title) LIKE '%test%';

-- 6. Vérification finale avec comptage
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
  RAISE NOTICE '✅ SUPPRESSION FORCÉE TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - Membres: %', member_count;
  
  IF org_count = 0 AND note_count = 0 AND vehicle_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count + vehicle_count);
    RAISE WARNING '   Vérifiez les résultats ci-dessus pour voir les IDs exacts.';
    RAISE WARNING '   Si des données persistent, supprimez-les manuellement par ID.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
