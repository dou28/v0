-- ============================================================================
-- NETTOYAGE DÉFINITIF - Toutes les données de test (contourne RLS)
-- ============================================================================
-- Ce script supprime TOUTES les données de test, même celles protégées par RLS
-- S'exécute avec les permissions du rôle postgres (contourne RLS)
-- ============================================================================

-- 1. LISTER toutes les données de test AVANT suppression
SELECT 
  'ORGANISATIONS AVANT SUPPRESSION' AS type,
  id,
  name,
  created_at
FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST%'
   OR name ~* 'test'
ORDER BY created_at DESC;

SELECT 
  'NOTES AVANT SUPPRESSION' AS type,
  id,
  title,
  organization_id,
  created_at
FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR title ~* 'test'
ORDER BY created_at DESC;

SELECT 
  'VÉHICULES AVANT SUPPRESSION' AS type,
  id,
  immatriculation,
  organization_id,
  created_at
FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR immatriculation ILIKE 'TEST%'
   OR immatriculation ~* 'test'
ORDER BY created_at DESC;

-- 2. SUPPRIMER les membres des organisations de test (en premier)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR name ILIKE 'TEST%'
     OR name ~* 'test'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 3. SUPPRIMER les organisations de test
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%'
   OR name ~* 'test';

-- 4. SUPPRIMER les notes de test (tous les patterns + IDs spécifiques)
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR title ~* 'test'
   OR id IN (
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
   );

-- 5. SUPPRIMER les véhicules de test
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR immatriculation ILIKE 'TEST%'
   OR immatriculation ILIKE 'TEST_TEMP_%'
   OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
   OR immatriculation ~* 'test';

-- 6. SUPPRIMER les clients de test
DELETE FROM clients
WHERE nom ILIKE '%TEST%'
   OR nom ILIKE 'Test%'
   OR nom ~* 'test';

-- 7. SUPPRIMER les chauffeurs de test
DELETE FROM drivers
WHERE nom ILIKE '%TEST%'
   OR prenom ILIKE '%TEST%'
   OR nom ILIKE 'Test%'
   OR prenom ILIKE 'Test%'
   OR nom ~* 'test'
   OR prenom ~* 'test';

-- 8. SUPPRIMER les interventions de test
DELETE FROM interventions
WHERE description ILIKE '%TEST%'
   OR type ILIKE '%TEST%'
   OR description ~* 'test'
   OR type ~* 'test';

-- 9. Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  client_count INTEGER;
  driver_count INTEGER;
  intervention_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations WHERE name ILIKE '%TEST%' OR name ~* 'test';
  SELECT COUNT(*) INTO note_count FROM notes WHERE title ILIKE '%TEST%' OR title ~* 'test';
  SELECT COUNT(*) INTO vehicle_count FROM vehicles WHERE immatriculation ILIKE '%TEST%' OR immatriculation ~* 'test';
  SELECT COUNT(*) INTO client_count FROM clients WHERE nom ILIKE '%TEST%' OR nom ~* 'test';
  SELECT COUNT(*) INTO driver_count FROM drivers WHERE nom ILIKE '%TEST%' OR prenom ILIKE '%TEST%' OR nom ~* 'test' OR prenom ~* 'test';
  SELECT COUNT(*) INTO intervention_count FROM interventions WHERE description ILIKE '%TEST%' OR type ILIKE '%TEST%' OR description ~* 'test' OR type ~* 'test';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ NETTOYAGE DÉFINITIF TERMINÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - Clients: %', client_count;
  RAISE NOTICE '   - Chauffeurs: %', driver_count;
  RAISE NOTICE '   - Interventions: %', intervention_count;
  
  IF org_count = 0 AND note_count = 0 AND vehicle_count = 0 AND client_count = 0 AND driver_count = 0 AND intervention_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
    RAISE NOTICE '   Rafraîchissez le DiagnosticCenter (F5) pour voir le résultat.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count + vehicle_count + client_count + driver_count + intervention_count);
    RAISE WARNING '   Consultez les résultats ci-dessus pour voir les données listées avant suppression.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
