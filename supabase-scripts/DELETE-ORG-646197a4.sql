-- ====================================
-- SUPPRIMER L'ORGANISATION TEST
-- ID: 646197a4-e4e2-4faf-aa07-5b75f345cf5e
-- ====================================

-- 1️⃣ VOIR L'ORGANISATION AVANT SUPPRESSION
SELECT id, name, type, created_at
FROM organizations
WHERE id = '646197a4-e4e2-4faf-aa07-5b75f345cf5e';

-- 2️⃣ DÉSACTIVER LES CONTRAINTES
SET session_replication_role = replica;

-- 3️⃣ SUPPRIMER L'ORGANISATION
DELETE FROM organizations
WHERE id = '646197a4-e4e2-4faf-aa07-5b75f345cf5e';

-- 4️⃣ RÉACTIVER LES CONTRAINTES
SET session_replication_role = DEFAULT;

-- 5️⃣ VÉRIFIER - VOIR TOUTES VOS ORGANISATIONS RESTANTES
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
ORDER BY created_at DESC;

-- ✅ L'organisation test doit avoir disparu !
