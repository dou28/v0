-- ============================================================================
-- SUPPRESSION FINALE - 4 données de test restantes (2 organisations, 2 notes)
-- ============================================================================
-- Ce script supprime TOUTES les données de test restantes avec patterns très larges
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
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
ORDER BY created_at DESC;

SELECT 
  'NOTES AVANT SUPPRESSION' AS type,
  id,
  title,
  organization_id,
  created_at
FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
ORDER BY created_at DESC;

-- 2. SUPPRIMER les membres des organisations de test (en premier)
WITH test_org_ids AS (
  SELECT id FROM organizations
  WHERE name ILIKE '%TEST%'
     OR UPPER(name) LIKE '%TEST%'
     OR LOWER(name) LIKE '%test%'
)
DELETE FROM organization_members
WHERE organization_id IN (SELECT id FROM test_org_ids);

-- 3. SUPPRIMER les organisations de test (pattern très large)
DELETE FROM organizations
WHERE name ILIKE '%TEST%'
   OR UPPER(name) LIKE '%TEST%'
   OR LOWER(name) LIKE '%test%'
   OR name ~* 'test'; -- Regex case-insensitive

-- 4. SUPPRIMER les notes de test (pattern très large)
DELETE FROM notes
WHERE title ILIKE '%TEST%'
   OR UPPER(title) LIKE '%TEST%'
   OR LOWER(title) LIKE '%test%'
   OR title ~* 'test'; -- Regex case-insensitive

-- 5. Vérification finale
DO $$
DECLARE
  org_count INTEGER;
  note_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count 
  FROM organizations 
  WHERE name ILIKE '%TEST%' 
     OR UPPER(name) LIKE '%TEST%' 
     OR LOWER(name) LIKE '%test%'
     OR name ~* 'test';
     
  SELECT COUNT(*) INTO note_count 
  FROM notes 
  WHERE title ILIKE '%TEST%' 
     OR UPPER(title) LIKE '%TEST%' 
     OR LOWER(title) LIKE '%test%'
     OR title ~* 'test';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ SUPPRESSION FINALE TERMINÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📊 Données restantes:';
  RAISE NOTICE '   - Organisations: %', org_count;
  RAISE NOTICE '   - Notes: %', note_count;
  
  IF org_count = 0 AND note_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES DONNÉES DE TEST ONT ÉTÉ SUPPRIMÉES !';
    RAISE NOTICE '   Le DiagnosticCenter devrait maintenant afficher 0 pollution.';
    RAISE NOTICE '   Rafraîchissez le DiagnosticCenter (F5) pour voir le résultat.';
  ELSE
    RAISE WARNING E'\n⚠️  % donnée(s) de test restante(s)', (org_count + note_count);
    RAISE WARNING '   Consultez les résultats ci-dessus pour voir les données listées avant suppression.';
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
