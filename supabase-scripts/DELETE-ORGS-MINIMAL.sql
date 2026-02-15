-- ====================================
-- SUPPRESSION MINIMALE - SEULEMENT LES ORGANISATIONS
-- ====================================

-- ✅ GARDER :
-- - abf6a3a9-3549-40d5-80d2-81d79c888d36 (Marchand & CO)
-- - 5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9 (GCMT du Centre)
-- - 2f08ea03-a8b7-4e53-a205-2bf77c30421d (Duncan perso)

-- 1️⃣ VOIR CE QUI SERA SUPPRIMÉ
SELECT id, name, type, created_at
FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- 2️⃣ DÉSACTIVER LES CONTRAINTES
SET session_replication_role = replica;

-- 3️⃣ SUPPRIMER LES ORGANISATIONS
DELETE FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- 4️⃣ RÉACTIVER LES CONTRAINTES
SET session_replication_role = DEFAULT;

-- 5️⃣ NETTOYER UNIQUEMENT LES TABLES QUI ONT organization_id
-- (On ignore celles qui n'en ont pas)

-- Tables SCI
DELETE FROM interventions_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

DELETE FROM vehicles_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

DELETE FROM clients_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

DELETE FROM notes_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Tables principales
DELETE FROM vehicles 
WHERE organization_id NOT IN (SELECT id FROM organizations);

DELETE FROM drivers 
WHERE organization_id NOT IN (SELECT id FROM organizations);

DELETE FROM interventions 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- 6️⃣ RÉSULTAT FINAL
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
ORDER BY created_at DESC;

-- ✅ Vous devez avoir 3 organisations !
