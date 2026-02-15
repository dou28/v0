-- ============================================================================
-- NETTOYAGE COMPLET - Toutes les données de test par IDs exacts
-- ============================================================================
-- Ce script supprime TOUTES les données de test détectées par le DiagnosticCenter
-- Utilise les IDs exacts pour garantir la suppression
-- ============================================================================

-- 1. Supprimer les notes de test (IDs fournis par l'utilisateur)
DELETE FROM notes
WHERE id IN (
  '274de63f-15a5-4f79-8eb2-f63b85a6d8f6',
  'c4c2cf1c-f88a-431f-995e-56279afc6199',
  'aa595512-f379-4af0-bf65-f6972ff0f71e',
  'd58aa793-729b-47c7-a9e3-d83aae1ef8e5',
  'b4702c9c-d847-412c-81c9-767fea500182',
  '83046305-a54d-41ea-aaba-220a369329f8',
  'f7ddca8c-d532-4826-b999-5710a4bd7942',
  'dfc764fd-f523-46e4-b38a-436dec4fd3fa',
  '9f71932e-7e55-4f10-872d-f0229ef27ac3',
  '9f665fa1-6ee7-458a-b28f-f3b4b6865479'
)
OR title ILIKE '%TEST%'
OR title ILIKE 'TEST_%'
OR title ILIKE 'TEST_DELETE_%'
OR title ILIKE 'TEST_DIAGNOSTIC_%';

-- 2. Supprimer les organisations de test (toutes celles contenant TEST)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR name ILIKE 'TEST_TEMP_ORG_%'
     OR name ILIKE 'TEST_PERMISSION_CHECK_%'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%';

-- 3. Supprimer les véhicules de test (tous ceux contenant TEST)
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR immatriculation ILIKE 'TEST_%'
   OR immatriculation ILIKE 'TEST_TEMP_%'
   OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%';

-- 4. Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations WHERE name ILIKE '%TEST%' OR name ~* 'test';
  SELECT COUNT(*) INTO note_count FROM notes WHERE title ILIKE '%TEST%' OR title ~* 'test';
  SELECT COUNT(*) INTO vehicle_count FROM vehicles WHERE immatriculation ILIKE '%TEST%' OR immatriculation ~* 'test';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ NETTOYAGE COMPLET TERMINÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  
  IF org_count = 0 AND note_count = 0 AND vehicle_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count + vehicle_count);
    RAISE WARNING '   Exécutez DIAGNOSTIC-DONNEES-TEST-RESTANTES.sql pour voir les détails.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;

