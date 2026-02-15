-- ====================================
-- NETTOYER LES ORGANISATIONS EN DOUBLE
-- ====================================

-- 🎯 QUELLE ORGANISATION VOULEZ-VOUS GARDER ?
-- Option A : Marchand & CO (l'originale)
-- Option B : Une des SCI

-- ========================================
-- OPTION A : GARDER "Marchand & CO" UNIQUEMENT
-- ========================================

-- 1️⃣ Liste des IDs à SUPPRIMER (toutes SAUF Marchand & CO)
DO $$
DECLARE
    marchand_id uuid := 'abf6a3a9-3549-40d5-80d2-81d79c888d36';
BEGIN
    -- Supprimer toutes les organisations SAUF Marchand & CO
    DELETE FROM organizations 
    WHERE id != marchand_id;
    
    RAISE NOTICE '✅ Organisations nettoyées ! Seul Marchand & CO reste.';
END $$;

-- 2️⃣ Changer le type de Marchand & CO en "Mécanique et Carrosserie"
UPDATE organizations
SET type = 'Mécanique et Carrosserie'
WHERE id = 'abf6a3a9-3549-40d5-80d2-81d79c888d36';

-- 3️⃣ Vérifier le résultat
SELECT id, name, type, created_at 
FROM organizations;

-- ========================================
-- OPTION B : GARDER UNE DES "SCI" UNIQUEMENT
-- ========================================
-- Si vous préférez garder "SCI" au lieu de "Marchand & CO", décommentez ci-dessous :

-- DO $$
-- DECLARE
--     sci_id uuid := '80e31752-6de8-4be4-a8be-4d813a0c0bcf'; -- La plus ancienne SCI
-- BEGIN
--     -- Supprimer toutes les organisations SAUF cette SCI
--     DELETE FROM organizations 
--     WHERE id != sci_id;
--     
--     RAISE NOTICE '✅ Organisations nettoyées ! Seul SCI reste.';
-- END $$;

-- UPDATE organizations
-- SET type = 'Mécanique et Carrosserie'
-- WHERE id = '80e31752-6de8-4be4-a8be-4d813a0c0bcf';

-- ========================================
-- RÉSULTAT FINAL
-- ========================================
SELECT 
    id,
    name,
    type,
    created_at,
    (SELECT COUNT(*) FROM vehicles WHERE organization_id = organizations.id) as nb_vehicles,
    (SELECT COUNT(*) FROM drivers WHERE organization_id = organizations.id) as nb_drivers,
    (SELECT COUNT(*) FROM clients_sci WHERE organization_id = organizations.id) as nb_clients_sci,
    (SELECT COUNT(*) FROM vehicles_sci WHERE organization_id = organizations.id) as nb_vehicles_sci
FROM organizations
ORDER BY created_at DESC;
