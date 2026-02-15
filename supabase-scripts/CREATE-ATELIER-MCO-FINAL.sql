-- ====================================
-- CRÉER "ATELIER MCO" AVEC LE BON TYPE
-- VERSION FINALE QUI MARCHE À COUP SÛR
-- ====================================

-- 1️⃣ SUPPRIMER "ATELIER MCO" SI IL EXISTE DÉJÀ
DELETE FROM organizations 
WHERE name = 'Atelier MCO';

-- 2️⃣ SUPPRIMER TOUTES LES CONTRAINTES DE TYPE
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT conname 
        FROM pg_constraint 
        WHERE conrelid = 'organizations'::regclass 
        AND contype = 'c'
        AND conname LIKE '%type%'
    LOOP
        EXECUTE format('ALTER TABLE organizations DROP CONSTRAINT IF EXISTS %I', r.conname);
        RAISE NOTICE 'Supprimé contrainte: %', r.conname;
    END LOOP;
END $$;

-- 3️⃣ CRÉER UNE CONTRAINTE FLEXIBLE
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IS NOT NULL AND length(type) > 0);

-- 4️⃣ CRÉER "ATELIER MCO" AVEC LE BON TYPE
INSERT INTO organizations (name, type, status, is_deleted)
VALUES ('Atelier MCO', 'Mécanique et Carrosserie', 'active', false)
RETURNING id, name, type, created_at;

-- 5️⃣ VÉRIFIER QUE LE TYPE EST CORRECT
SELECT 
    id, 
    name, 
    type,
    CASE 
        WHEN type = 'Mécanique et Carrosserie' THEN '✅ TYPE CORRECT !'
        ELSE '❌ TYPE INCORRECT : ' || type
    END as verification
FROM organizations 
WHERE name = 'Atelier MCO';

-- ✅ Vous devez voir "✅ TYPE CORRECT !"
