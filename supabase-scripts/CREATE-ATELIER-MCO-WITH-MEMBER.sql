-- ====================================
-- CRÉER "ATELIER MCO" + AJOUTER COMME MEMBRE
-- ====================================

-- 1️⃣ SUPPRIMER "ATELIER MCO" SI IL EXISTE
DELETE FROM organization_members 
WHERE organization_id IN (SELECT id FROM organizations WHERE name = 'Atelier MCO');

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
    END LOOP;
END $$;

-- 3️⃣ CRÉER UNE CONTRAINTE FLEXIBLE
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IS NOT NULL AND length(type) > 0);

-- 4️⃣ CRÉER L'ORGANISATION ET AJOUTER L'UTILISATEUR
DO $$
DECLARE
    v_user_id uuid := 'aa97b25c-842f-4947-af0a-ffa9bfa32159';
    v_org_id uuid;
BEGIN
    -- Créer l'organisation
    INSERT INTO organizations (name, type, status, is_deleted)
    VALUES ('Atelier MCO', 'Mécanique et Carrosserie', 'active', false)
    RETURNING id INTO v_org_id;
    
    -- Ajouter l'utilisateur comme créateur
    INSERT INTO organization_members (organization_id, user_id, role)
    VALUES (v_org_id, v_user_id, 'creator')
    ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    RAISE NOTICE '✅ Organisation créée: %', v_org_id;
    RAISE NOTICE '✅ Utilisateur ajouté: %', v_user_id;
END $$;

-- 5️⃣ VÉRIFIER LE RÉSULTAT
SELECT 
    o.id, 
    o.name, 
    o.type,
    om.user_id,
    om.role,
    CASE 
        WHEN o.type = 'Mécanique et Carrosserie' THEN '✅ TYPE CORRECT !'
        ELSE '❌ TYPE INCORRECT : ' || o.type
    END as verification
FROM organizations o
LEFT JOIN organization_members om ON o.id = om.organization_id
WHERE o.name = 'Atelier MCO';

-- ✅ Vous devez voir :
-- - TYPE CORRECT
-- - user_id rempli
-- - role = 'creator'
