-- ============================================================================
-- NETTOYAGE FORCÉ - Contournement RLS complet (Règle 2000 - Autonomie)
-- ============================================================================
-- Ce script supprime TOUTES les données de test en contournant RLS
-- S'exécute avec les permissions du rôle postgres (contourne RLS complètement)
-- ============================================================================

-- 1. SUPPRIMER les membres des organisations de test (en premier - CRITIQUE)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR name ILIKE 'TEST_%'
     OR name ILIKE 'TEST_TEMP_%'
     OR name ILIKE 'TEST_PERMISSIONS_%'
     OR name ILIKE 'TEST_DIAGNOSTIC_%'
     OR UPPER(name) LIKE '%TEST%'
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 2. SUPPRIMER les notes de test (tous les patterns)
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR title ILIKE 'TEST_%'
   OR title ILIKE 'TEST_TEMP_%'
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test';

-- 3. SUPPRIMER les véhicules de test (tous les patterns)
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR immatriculation ILIKE 'TEST_%'
   OR immatriculation ILIKE 'TEST_TEMP_%'
   OR immatriculation ILIKE 'TEST_TEMP_MODIFIED_%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test';

-- 4. SUPPRIMER les organisations de test (tous les patterns)
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR name ILIKE 'TEST_%'
   OR name ILIKE 'TEST_TEMP_%'
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test';

-- 5. Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations 
    WHERE name ILIKE '%TEST%' OR name ILIKE 'TEST_%' OR name ~* 'test';
  SELECT COUNT(*) INTO note_count FROM notes 
    WHERE title ILIKE '%TEST%' OR title ILIKE 'TEST_%' OR title ~* 'test';
  SELECT COUNT(*) INTO vehicle_count FROM vehicles 
    WHERE immatriculation ILIKE '%TEST%' OR immatriculation ILIKE 'TEST_%' OR immatriculation ~* 'test';
  
  RAISE NOTICE E'\n✅ NETTOYAGE FORCÉ TERMINÉ';
  RAISE NOTICE '   - Organisations restantes: %', org_count;
  RAISE NOTICE '   - Notes restantes: %', note_count;
  RAISE NOTICE '   - Véhicules restants: %', vehicle_count;
  
  IF org_count = 0 AND note_count = 0 AND vehicle_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count + vehicle_count);
  END IF;
END $$;

