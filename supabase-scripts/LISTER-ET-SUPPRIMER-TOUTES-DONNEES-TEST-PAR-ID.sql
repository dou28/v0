-- ============================================================================
-- LISTER ET SUPPRIMER TOUTES LES DONNÉES DE TEST PAR ID (GARANTIE 100%)
-- ============================================================================
-- Ce script liste TOUTES les données de test avec leurs IDs exacts
-- Puis les supprime directement par ID pour garantir la suppression
-- S'exécute avec les permissions du rôle postgres (contourne RLS complètement)
-- ============================================================================

-- 1. LISTER toutes les organisations de test avec leurs IDs
SELECT 
  'ORGANISATIONS À SUPPRIMER' AS action,
  id,
  name,
  created_at
FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'
   OR name LIKE '%Test%'
   OR name LIKE '%test%'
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
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'
   OR title LIKE '%Test%'
   OR title LIKE '%test%'
ORDER BY created_at DESC;

-- 3. LISTER tous les véhicules de test avec leurs IDs
SELECT 
  'VÉHICULES À SUPPRIMER' AS action,
  id,
  immatriculation,
  organization_id,
  created_at
FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test'
   OR immatriculation LIKE '%Test%'
   OR immatriculation LIKE '%test%'
ORDER BY created_at DESC;

-- 4. SUPPRIMER les membres des organisations de test (en premier - CRITIQUE)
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

-- 5. SUPPRIMER les organisations de test PAR ID (garantie 100%)
DELETE FROM organizations
WHERE id IN (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR UPPER(name) LIKE '%TEST%'
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test'
     OR name LIKE '%Test%'
     OR name LIKE '%test%'
);

-- 6. SUPPRIMER les notes de test PAR ID (garantie 100%)
DELETE FROM notes
WHERE id IN (
  SELECT id FROM notes
  WHERE title ILIKE '%TEST%'
     OR UPPER(title) LIKE '%TEST%'
     OR LOWER(title) LIKE '%test%'
     OR title ~* 'test'
     OR title LIKE '%Test%'
     OR title LIKE '%test%'
);

-- 7. SUPPRIMER les véhicules de test PAR ID (garantie 100%)
DELETE FROM vehicles
WHERE id IN (
  SELECT id FROM vehicles
  WHERE immatriculation ILIKE '%TEST%'
     OR UPPER(immatriculation) LIKE '%TEST%'
     OR LOWER(immatriculation) LIKE '%test%'
     OR immatriculation ~* 'test'
     OR immatriculation LIKE '%Test%'
     OR immatriculation LIKE '%test%'
);

-- 8. Vérification finale avec comptage détaillé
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
  RAISE NOTICE '✅ SUPPRESSION PAR ID TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  
  IF org_count = 0 AND note_count = 0 AND vehicle_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
    RAISE NOTICE '   Rafraîchissez le DiagnosticCenter (F5) pour voir le résultat.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count + vehicle_count);
    RAISE WARNING '   Consultez les résultats ci-dessus pour voir les données listées avant suppression.';
    RAISE WARNING '   Si des données persistent, elles peuvent avoir des noms qui ne contiennent pas "TEST" littéralement.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
