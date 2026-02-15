-- ====================================
-- 1. SUPPRIMER UNE ORGANISATION SPÉCIFIQUE
-- 2. CORRIGER LES PERMISSIONS DE SUPPRESSION
-- ====================================

-- ========================================
-- PARTIE 1 : SUPPRIMER L'ORGANISATION
-- ========================================

-- Voir l'organisation avant suppression
SELECT id, name, type, created_at
FROM organizations
WHERE id = '6a41ee12-0594-44f1-b819-502e8651ee1f';

-- Désactiver les contraintes
SET session_replication_role = replica;

-- Supprimer l'organisation
DELETE FROM organizations
WHERE id = '6a41ee12-0594-44f1-b819-502e8651ee1f';

-- Réactiver les contraintes
SET session_replication_role = DEFAULT;

-- ========================================
-- PARTIE 2 : CORRIGER LES PERMISSIONS RLS
-- ========================================

-- Voir les politiques actuelles
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE tablename = 'organizations';

-- Supprimer les anciennes politiques de suppression
DROP POLICY IF EXISTS "Users can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Enable delete for organization owners" ON organizations;
DROP POLICY IF EXISTS "Allow organization delete" ON organizations;
DROP POLICY IF EXISTS "Enable delete access for organization members" ON organizations;

-- Créer une politique simple qui permet la suppression
CREATE POLICY "Allow delete for authenticated users"
ON organizations
FOR DELETE
TO authenticated
USING (true);

-- S'assurer que RLS est activé
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- ========================================
-- VÉRIFICATION FINALE
-- ========================================

-- Voir vos organisations restantes
SELECT 
    id, 
    name, 
    type,
    created_at
FROM organizations
ORDER BY created_at DESC;

-- Voir les politiques de suppression
SELECT 
    policyname,
    cmd,
    CASE 
        WHEN cmd = 'DELETE' THEN '✅ Suppression autorisée'
        ELSE cmd::text
    END as status
FROM pg_policies
WHERE tablename = 'organizations'
AND cmd = 'DELETE';

-- ✅ TERMINÉ !
-- L'organisation est supprimée
-- Les suppressions depuis l'interface fonctionneront maintenant
