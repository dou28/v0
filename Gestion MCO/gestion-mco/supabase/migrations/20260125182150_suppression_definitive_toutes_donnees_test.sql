-- ============================================================================
-- SUPPRESSION DÉFINITIVE - TOUTES LES DONNÉES DE TEST (MIGRATION AUTOMATIQUE)
-- ============================================================================
-- Cette migration supprime TOUTES les données de test de manière définitive
-- S'exécute automatiquement lors de supabase db push
-- Contourne RLS complètement avec le rôle postgres
-- ============================================================================

-- 1. SUPPRIMER les membres des organisations de test (en premier - CRITIQUE)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR UPPER(name) LIKE '%TEST%'
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test'
     OR name LIKE '%Test%'
     OR name LIKE '%test%'
     OR name SIMILAR TO '%[Tt][Ee][Ss][Tt]%'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 2. SUPPRIMER les organisations de test (patterns ultra-larges)
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'
   OR name LIKE '%Test%'
   OR name LIKE '%test%'
   OR name SIMILAR TO '%[Tt][Ee][Ss][Tt]%';

-- 3. SUPPRIMER les notes de test (patterns ultra-larges)
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'
   OR title LIKE '%Test%'
   OR title LIKE '%test%'
   OR title SIMILAR TO '%[Tt][Ee][Ss][Tt]%';

-- 4. SUPPRIMER les véhicules de test (patterns ultra-larges)
DELETE FROM vehicles
WHERE immatriculation ILIKE '%TEST%'
   OR UPPER(immatriculation) LIKE '%TEST%'
   OR LOWER(immatriculation) LIKE '%test%'
   OR immatriculation ~* 'test'
   OR immatriculation LIKE '%Test%'
   OR immatriculation LIKE '%test%'
   OR immatriculation SIMILAR TO '%[Tt][Ee][Ss][Tt]%';

-- 5. SUPPRIMER les clients de test (patterns ultra-larges)
DELETE FROM clients
WHERE nom ILIKE '%TEST%'
   OR UPPER(nom) LIKE '%TEST%'
   OR LOWER(nom) LIKE '%test%'
   OR nom ~* 'test'
   OR nom LIKE '%Test%'
   OR nom LIKE '%test%'
   OR nom SIMILAR TO '%[Tt][Ee][Ss][Tt]%';

-- 6. SUPPRIMER les chauffeurs de test (patterns ultra-larges)
DELETE FROM drivers
WHERE nom ILIKE '%TEST%'
   OR prenom ILIKE '%TEST%'
   OR UPPER(nom) LIKE '%TEST%'
   OR UPPER(prenom) LIKE '%TEST%'
   OR LOWER(nom) LIKE '%test%'
   OR LOWER(prenom) LIKE '%test%'
   OR nom ~* 'test'
   OR prenom ~* 'test'
   OR nom LIKE '%Test%'
   OR prenom LIKE '%Test%'
   OR nom LIKE '%test%'
   OR prenom LIKE '%test%';

-- 7. SUPPRIMER les interventions de test (patterns ultra-larges)
DELETE FROM interventions
WHERE description ILIKE '%TEST%'
   OR type ILIKE '%TEST%'
   OR UPPER(description) LIKE '%TEST%'
   OR UPPER(type) LIKE '%TEST%'
   OR LOWER(description) LIKE '%test%'
   OR LOWER(type) LIKE '%test%'
   OR description ~* 'test'
   OR type ~* 'test'
   OR description LIKE '%Test%'
   OR type LIKE '%Test%'
   OR description LIKE '%test%'
   OR type LIKE '%test%';

-- 8. Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
  vehicle_count INTEGER;
  total_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations 
    WHERE name ILIKE '%TEST%' OR UPPER(name) LIKE '%TEST%' OR LOWER(name) LIKE '%test%' OR name ~* 'test';
  SELECT COUNT(*) INTO note_count FROM notes 
    WHERE title ILIKE '%TEST%' OR UPPER(title) LIKE '%TEST%' OR LOWER(title) LIKE '%test%' OR title ~* 'test';
  SELECT COUNT(*) INTO vehicle_count FROM vehicles 
    WHERE immatriculation ILIKE '%TEST%' OR UPPER(immatriculation) LIKE '%TEST%' OR LOWER(immatriculation) LIKE '%test%' OR immatriculation ~* 'test';
  
  total_count := org_count + note_count + vehicle_count;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ SUPPRESSION DÉFINITIVE TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  RAISE NOTICE '   - Véhicules: %', vehicle_count;
  RAISE NOTICE '   - TOTAL: %', total_count;
  
  IF total_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', total_count;
    RAISE WARNING '   Ces données peuvent avoir des noms qui ne contiennent pas "TEST" littéralement.';
    RAISE WARNING '   Exécutez DIAGNOSTIC-COMPLET-7-DONNEES-RESTANTES.sql pour les identifier.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;

