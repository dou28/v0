-- ====================================
-- AJOUTER LE TYPE "Mécanique et Carrosserie"
-- ====================================

-- 1️⃣ VOIR LA CONTRAINTE ACTUELLE
SELECT 
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'organizations'::regclass
AND contype = 'c';

-- 2️⃣ SUPPRIMER L'ANCIENNE CONTRAINTE
ALTER TABLE organizations 
DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 3️⃣ CRÉER UNE NOUVELLE CONTRAINTE AVEC "Mécanique et Carrosserie"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IN (
    'fleet',
    'taxi',
    'vtc',
    'transport',
    'ambulance',
    'school_transport',
    'delivery',
    'rental',
    'other',
    'Mécanique et Carrosserie'
));

-- 4️⃣ MAINTENANT CHANGER LE TYPE DE "SCI"
UPDATE organizations
SET type = 'Mécanique et Carrosserie'
WHERE name = 'SCI';

-- 5️⃣ VÉRIFIER
SELECT id, name, type, created_at 
FROM organizations 
WHERE type = 'Mécanique et Carrosserie';
