-- ============================================
-- CORRIGER LES TYPES D'ORGANISATIONS MAL ENREGISTRÉS
-- ============================================

-- 1. Afficher toutes les organisations et leurs types actuels
SELECT 
  id,
  name,
  type,
  created_at
FROM organizations
ORDER BY created_at DESC
LIMIT 20;

-- 2. Identifier les organisations qui devraient être "Mécanique et Carrosserie" ou "mechanic"
-- (basé sur le nom ou d'autres critères - À ADAPTER selon vos besoins)
DO $$
DECLARE
  org_rec RECORD;
  corrected_count INTEGER := 0;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'CORRECTION DES TYPES D''ORGANISATIONS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Corriger les organisations qui ont "Mécanique", "Carrosserie", "SCI" ou "Atelier" dans le nom
  -- et qui sont actuellement "entreprise"
  FOR org_rec IN 
    SELECT id, name, type
    FROM organizations
    WHERE (
      LOWER(name) LIKE '%mécanique%' 
      OR LOWER(name) LIKE '%carrosserie%'
      OR LOWER(name) LIKE '%atelier%'
      OR LOWER(name) LIKE '%sci%'
      OR LOWER(name) LIKE '%mco%'
    )
    AND (type = 'entreprise' OR type IS NULL)
  LOOP
    RAISE NOTICE '🔧 Correction: "%" (ID: %)', org_rec.name, org_rec.id;
    RAISE NOTICE '   Type actuel: %', org_rec.type;
    RAISE NOTICE '   Nouveau type: Mécanique et Carrosserie';
    
    UPDATE organizations
    SET type = 'Mécanique et Carrosserie'
    WHERE id = org_rec.id;
    
    corrected_count := corrected_count + 1;
  END LOOP;
  
  -- Afficher toutes les organisations pour vérification manuelle
  RAISE NOTICE '';
  RAISE NOTICE '📋 Liste de toutes les organisations (pour vérification manuelle) :';
  FOR org_rec IN 
    SELECT id, name, type, created_at
    FROM organizations
    ORDER BY created_at DESC
    LIMIT 20
  LOOP
    RAISE NOTICE '   - "%" : type = "%"', org_rec.name, org_rec.type;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ % organisation(s) corrigée(s)', corrected_count;
  RAISE NOTICE '';
END $$;

-- 3. Vérifier les types après correction
SELECT 
  type,
  COUNT(*) as count
FROM organizations
GROUP BY type
ORDER BY count DESC;

-- 4. S'assurer que la contrainte CHECK accepte tous les types nécessaires
DO $$
BEGIN
  -- Supprimer l'ancienne contrainte si elle existe
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'organizations_type_check' 
    AND conrelid = 'organizations'::regclass
  ) THEN
    ALTER TABLE organizations DROP CONSTRAINT organizations_type_check;
    RAISE NOTICE '✅ Ancienne contrainte CHECK supprimée';
  END IF;
  
  -- Recréer avec tous les types valides
  ALTER TABLE organizations 
  ADD CONSTRAINT organizations_type_check 
  CHECK (
    type IS NOT NULL 
    AND type IN (
      'fleet', 
      'multi-management', 
      'mechanic',
      'Mécanique et Carrosserie',
      'budget', 
      'taxi-fleet', 
      'entreprise', 
      'planning'
    )
  );
  
  RAISE NOTICE '✅ Contrainte CHECK recréée avec tous les types valides';
END $$;

-- 5. Vérification finale
SELECT 
  '✅ Vérification finale' AS status,
  COUNT(*) FILTER (WHERE type = 'Mécanique et Carrosserie') AS mecanique_carrosserie,
  COUNT(*) FILTER (WHERE type = 'mechanic') AS mechanic_ancien,
  COUNT(*) FILTER (WHERE type = 'planning') AS planning,
  COUNT(*) FILTER (WHERE type = 'entreprise') AS entreprise,
  COUNT(*) AS total
FROM organizations;
