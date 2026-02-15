-- ====================================
-- CRÉER UNE NOUVELLE ORGANISATION "ATELIER MCO"
-- Type: Mécanique et Carrosserie
-- ====================================

-- 1️⃣ SUPPRIMER L'ANCIENNE CONTRAINTE
ALTER TABLE organizations 
DROP CONSTRAINT IF EXISTS organizations_type_check;

-- 2️⃣ CRÉER UNE NOUVELLE CONTRAINTE FLEXIBLE
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (
    type IS NOT NULL 
    AND length(type) > 0
);

-- 3️⃣ CRÉER LA NOUVELLE ORGANISATION
-- ⚠️ IMPORTANT : Le type DOIT être exactement "Mécanique et Carrosserie"
INSERT INTO organizations (name, type, status)
VALUES ('Atelier MCO', 'Mécanique et Carrosserie', 'active')
RETURNING id, name, type, created_at;

-- Si erreur de contrainte, exécutez d'abord :
-- ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_type_check;
-- ALTER TABLE organizations ADD CONSTRAINT organizations_type_check CHECK (type IS NOT NULL AND length(type) > 0);

-- 4️⃣ VOIR TOUTES VOS ORGANISATIONS
SELECT 
    id, 
    name, 
    type,
    created_at,
    CASE 
        WHEN type = 'Mécanique et Carrosserie' THEN '🎨 Nouveau Dashboard !'
        ELSE '📊 Dashboard standard'
    END as dashboard_type
FROM organizations
ORDER BY created_at DESC;

-- ✅ TERMINÉ ! 
-- Vous avez maintenant 4 organisations :
-- - Atelier MCO (Mécanique et Carrosserie) → Nouveau Dashboard 🎨
-- - GCMT du Centre (taxi-fleet)
-- - Duncan perso (budget)
-- - Marchand & CO (fleet)
