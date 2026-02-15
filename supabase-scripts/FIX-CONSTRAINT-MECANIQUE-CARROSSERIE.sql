-- ============================================
-- CORRIGER LA CONTRAINTE CHECK POUR ACCEPTER "Mécanique et Carrosserie"
-- ============================================

-- 1. Vérifier la contrainte actuelle
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname = 'organizations_type_check' 
  AND conrelid = 'organizations'::regclass;

-- 2. Supprimer l'ancienne contrainte
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 3. Recréer la contrainte avec TOUS les types valides (y compris "Mécanique et Carrosserie")
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (
  type IS NOT NULL 
  AND type IN (
    'fleet', 
    'multi-management', 
    'mechanic',
    'Mécanique et Carrosserie',  -- Type avec espace et caractères spéciaux
    'budget', 
    'taxi-fleet', 
    'entreprise', 
    'planning'
  )
);

-- 4. Vérifier que la contrainte est bien créée
SELECT 
  '✅ Contrainte CHECK mise à jour' AS status,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname = 'organizations_type_check' 
  AND conrelid = 'organizations'::regclass;

-- 5. Corriger l'atelier SCI
DO $$
DECLARE
  org_rec RECORD;
  corrected_count INTEGER := 0;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'CORRECTION DE L''ATELIER SCI';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Corriger les organisations qui ont "Mécanique", "Carrosserie", "SCI" ou "Atelier" dans le nom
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
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ % organisation(s) corrigée(s)', corrected_count;
  RAISE NOTICE '';
  
  -- Afficher toutes les organisations pour vérification
  RAISE NOTICE '📋 Liste de toutes les organisations :';
  FOR org_rec IN 
    SELECT id, name, type, created_at
    FROM organizations
    ORDER BY created_at DESC
  LOOP
    RAISE NOTICE '   - "%" : type = "%"', org_rec.name, org_rec.type;
  END LOOP;
END $$;

-- 6. Vérification finale
SELECT 
  '✅ Vérification finale' AS status,
  COUNT(*) FILTER (WHERE type = 'Mécanique et Carrosserie') AS mecanique_carrosserie,
  COUNT(*) FILTER (WHERE type = 'mechanic') AS mechanic_ancien,
  COUNT(*) FILTER (WHERE type = 'planning') AS planning,
  COUNT(*) FILTER (WHERE type = 'entreprise') AS entreprise,
  COUNT(*) AS total
FROM organizations;
