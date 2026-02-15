-- ====================================
-- SUPPRIMER LES ORGANISATIONS EN DOUBLE
-- ====================================

-- ✅ ORGANISATIONS À GARDER (ne seront PAS supprimées) :
-- - abf6a3a9-3549-40d5-80d2-81d79c888d36 (Marchand & CO)
-- - 5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9 (GCMT du Centre)
-- - 2f08ea03-a8b7-4e53-a205-2bf77c30421d (Duncan perso)

-- ❌ TOUTES LES AUTRES SERONT SUPPRIMÉES (SCI, test, doublons)

-- 1️⃣ VOIR CE QUI VA ÊTRE SUPPRIMÉ
SELECT 
    id, 
    name, 
    type,
    created_at,
    (SELECT COUNT(*) FROM vehicles WHERE organization_id = organizations.id) as nb_vehicles,
    (SELECT COUNT(*) FROM drivers WHERE organization_id = organizations.id) as nb_drivers
FROM organizations
WHERE id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
)
ORDER BY created_at DESC;

-- 2️⃣ SUPPRIMER TOUTES LES DONNÉES LIÉES (véhicules, drivers, notes, etc.)
-- On doit supprimer dans l'ordre à cause des Foreign Keys

-- Supprimer les données SCI liées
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

-- Supprimer les données de gestion de flotte liées
DELETE FROM driver_assignments 
WHERE organization_id NOT IN (
    'abf6a3a9-3549-40d5-80d2-81d79c888d36',
    '5fc8fa6f-d666-4fb1-a1fa-347e409bb8c9',
    '2f08ea03-a8b7-4e53-a205-2bf77c30421d'
);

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

-- 4️⃣ VÉRIFIER LE RÉSULTAT FINAL (doit afficher SEULEMENT 3 organisations)
SELECT 
    id, 
    name, 
    type,
    created_at,
    (SELECT COUNT(*) FROM vehicles WHERE organization_id = organizations.id) as nb_vehicles,
    (SELECT COUNT(*) FROM drivers WHERE organization_id = organizations.id) as nb_drivers
FROM organizations
ORDER BY created_at DESC;

-- ✅ Terminé ! Vous devriez avoir exactement 3 organisations.
