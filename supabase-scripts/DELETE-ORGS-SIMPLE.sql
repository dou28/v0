-- ====================================
-- SUPPRESSION SIMPLE DES ORGANISATIONS EN DOUBLE
-- ====================================

-- ✅ ORGANISATIONS À GARDER :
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

-- 2️⃣ DÉSACTIVER TEMPORAIREMENT LES CONTRAINTES
SET session_replication_role = replica;

-- 3️⃣ SUPPRIMER DIRECTEMENT LES ORGANISATIONS
DELETE FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- 4️⃣ RÉACTIVER LES CONTRAINTES
SET session_replication_role = DEFAULT;

-- 5️⃣ NETTOYER LES DONNÉES ORPHELINES (tables avec organization_id)
-- Interventions SCI
DELETE FROM interventions_sci WHERE organization_id IS NULL;
DELETE FROM interventions_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Vehicles SCI
DELETE FROM vehicles_sci WHERE organization_id IS NULL;
DELETE FROM vehicles_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Clients SCI
DELETE FROM clients_sci WHERE organization_id IS NULL;
DELETE FROM clients_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Notes SCI
DELETE FROM notes_sci WHERE organization_id IS NULL;
DELETE FROM notes_sci 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Vehicles
DELETE FROM vehicles WHERE organization_id IS NULL;
DELETE FROM vehicles 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Drivers
DELETE FROM drivers WHERE organization_id IS NULL;
DELETE FROM drivers 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Notes
DELETE FROM notes WHERE organization_id IS NULL;
DELETE FROM notes 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- Interventions
DELETE FROM interventions WHERE organization_id IS NULL;
DELETE FROM interventions 
WHERE organization_id NOT IN (SELECT id FROM organizations);

-- 6️⃣ VÉRIFIER LE RÉSULTAT
SELECT 
    id, 
    name, 
    type,
    created_at,
    (SELECT COUNT(*) FROM vehicles WHERE organization_id = organizations.id) as vehicles,
    (SELECT COUNT(*) FROM drivers WHERE organization_id = organizations.id) as drivers
FROM organizations
ORDER BY created_at DESC;
