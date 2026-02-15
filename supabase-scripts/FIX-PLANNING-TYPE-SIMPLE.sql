-- ============================================
-- CORRECTION SIMPLE : Permettre le type "planning"
-- ============================================

-- 1. Supprimer la valeur par défaut de la colonne type
ALTER TABLE organizations ALTER COLUMN type DROP DEFAULT;

-- 2. Supprimer l'ancienne contrainte CHECK si elle existe
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 3. Ajouter la nouvelle contrainte CHECK avec "planning"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning'));

-- 4. Vérification
SELECT 
  '✅ Contrainte CHECK mise à jour' AS status,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conname = 'organizations_type_check' 
  AND conrelid = 'organizations'::regclass;

-- 5. Vérifier qu'il n'y a plus de valeur par défaut
SELECT 
  '✅ Vérification valeur par défaut' AS status,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'organizations'
  AND column_name = 'type';
