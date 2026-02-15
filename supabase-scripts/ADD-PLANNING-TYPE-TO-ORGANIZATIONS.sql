-- ============================================
-- AJOUTER LE TYPE "planning" À LA TABLE organizations
-- ============================================
-- Ce script ajoute "planning" aux valeurs autorisées pour le type d'organisation

-- 1. Supprimer l'ancienne contrainte CHECK
ALTER TABLE organizations 
DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 2. Ajouter la nouvelle contrainte CHECK avec "planning"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning'));

-- 3. Vérifier que la contrainte a été appliquée
SELECT 
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'organizations'::regclass
  AND conname = 'organizations_type_check';

-- ============================================
-- COMMENTAIRE
-- ============================================
COMMENT ON COLUMN organizations.type IS 'Type d''organisation: fleet, multi-management, mechanic, budget, taxi-fleet, entreprise, planning';
