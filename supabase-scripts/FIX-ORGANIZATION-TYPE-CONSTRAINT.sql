-- ====================================
-- CORRIGER LA CONTRAINTE DE TYPE D'ORGANISATION
-- ====================================

-- 1️⃣ VOIR TOUS LES TYPES ACTUELLEMENT UTILISÉS
SELECT DISTINCT type, COUNT(*) as count
FROM organizations
GROUP BY type
ORDER BY count DESC;

-- 2️⃣ SUPPRIMER LA CONTRAINTE ACTUELLE (sans vérification)
ALTER TABLE organizations 
DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 3️⃣ CRÉER UNE NOUVELLE CONTRAINTE FLEXIBLE
-- On accepte TOUS les types existants + "Mécanique et Carrosserie"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (
    type IS NOT NULL 
    AND length(type) > 0
);

-- OU si vous préférez une liste complète, décommentez ci-dessous et ajustez :
-- ALTER TABLE organizations 
-- ADD CONSTRAINT organizations_type_check 
-- CHECK (type IN (
--     'fleet',
--     'taxi', 
--     'vtc',
--     'transport',
--     'ambulance',
--     'school_transport',
--     'delivery',
--     'rental',
--     'logistics',
--     'maintenance',
--     'construction',
--     'agriculture',
--     'public_service',
--     'emergency',
--     'other',
--     'Mécanique et Carrosserie'
-- ));

-- 4️⃣ CHANGER LE TYPE DE "SCI"
UPDATE organizations
SET type = 'Mécanique et Carrosserie'
WHERE name = 'SCI';

-- 5️⃣ VÉRIFIER
SELECT id, name, type, created_at 
FROM organizations 
ORDER BY created_at DESC;
