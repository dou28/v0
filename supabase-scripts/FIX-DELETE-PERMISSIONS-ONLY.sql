-- ====================================
-- CORRIGER LES PERMISSIONS DE SUPPRESSION
-- (Sans supprimer d'organisations)
-- ====================================

-- 1️⃣ VOIR LES POLITIQUES ACTUELLES
SELECT 
    policyname,
    cmd,
    permissive
FROM pg_policies
WHERE tablename = 'organizations';

-- 2️⃣ SUPPRIMER LES ANCIENNES POLITIQUES RESTRICTIVES
DROP POLICY IF EXISTS "Users can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Enable delete for organization owners" ON organizations;
DROP POLICY IF EXISTS "Allow organization delete" ON organizations;
DROP POLICY IF EXISTS "Enable delete access for organization members" ON organizations;
DROP POLICY IF EXISTS "Allow delete for authenticated users" ON organizations;

-- 3️⃣ CRÉER UNE POLITIQUE SIMPLE DE SUPPRESSION
CREATE POLICY "Enable delete for authenticated users"
ON organizations
FOR DELETE
TO authenticated
USING (true);

-- 4️⃣ S'ASSURER QUE RLS EST ACTIVÉ
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- 5️⃣ VÉRIFIER LES NOUVELLES POLITIQUES
SELECT 
    policyname,
    cmd as command,
    CASE 
        WHEN cmd = 'DELETE' THEN '✅ Suppression autorisée'
        ELSE cmd::text
    END as status
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd;

-- ✅ TERMINÉ !
-- Vous pouvez maintenant supprimer des organisations depuis l'interface
