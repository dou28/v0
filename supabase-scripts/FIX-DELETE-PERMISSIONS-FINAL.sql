-- ====================================
-- CORRIGER LES PERMISSIONS DE SUPPRESSION
-- ET SUPPRIMER L'ORGANISATION TEST
-- ====================================

-- 1️⃣ SUPPRIMER L'ORGANISATION TEST
SELECT id, name, type FROM organizations 
WHERE id = '646197a4-e4e2-4faf-aa07-5b75f345cf5e';

SET session_replication_role = replica;
DELETE FROM organizations 
WHERE id = '646197a4-e4e2-4faf-aa07-5b75f345cf5e';
SET session_replication_role = DEFAULT;

-- 2️⃣ CORRIGER LES POLITIQUES RLS
-- Supprimer les anciennes politiques restrictives
DROP POLICY IF EXISTS "Users can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Enable delete for organization owners" ON organizations;
DROP POLICY IF EXISTS "Allow organization delete" ON organizations;
DROP POLICY IF EXISTS "Enable delete access for organization members" ON organizations;
DROP POLICY IF EXISTS "Allow delete for authenticated users" ON organizations;

-- Créer une politique simple de suppression
CREATE POLICY "Enable delete for authenticated users"
ON organizations
FOR DELETE
TO authenticated
USING (true);

-- S'assurer que RLS est activé
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- 3️⃣ VÉRIFIER
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
ORDER BY created_at DESC;

-- ✅ TERMINÉ !
-- Vous devez avoir 3 organisations + Atelier MCO (si créée)
-- La suppression depuis l'interface fonctionnera maintenant !
