-- ====================================
-- SUPPRIMER LES ORGANISATIONS EN DOUBLE (VERSION SÉCURISÉE)
-- ====================================

-- ✅ ORGANISATIONS À GARDER :
-- - abf6a3a9-3549-40d5-80d2-81d79c888d36 (Marchand & CO)
-- - 5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9 (GCMT du Centre)
-- - 2f08ea03-a8b7-4e53-a205-2bf77c30421d (Duncan perso)

-- 1️⃣ VOIR CE QUI VA ÊTRE SUPPRIMÉ
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
)
ORDER BY created_at DESC;

-- 2️⃣ SUPPRIMER LES DONNÉES LIÉES (en vérifiant que les tables existent)

-- Tables SCI
DELETE FROM interventions_sci 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM vehicles_sci 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM clients_sci 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM notes_sci 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- Tables de gestion de flotte
DELETE FROM interventions 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM prestations 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM clients 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM notes 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM geolocalization_devices 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM vehicles 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM drivers 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

DELETE FROM organization_settings 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- 3️⃣ SUPPRIMER LES ORGANISATIONS EN DOUBLE
DELETE FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

-- 4️⃣ VÉRIFIER LE RÉSULTAT FINAL
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
ORDER BY created_at DESC;

-- ✅ Vous devriez avoir exactement 3 organisations !
