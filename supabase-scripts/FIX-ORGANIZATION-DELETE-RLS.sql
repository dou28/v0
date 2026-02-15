-- ====================================
-- CORRIGER LES PERMISSIONS DE SUPPRESSION
-- ====================================

-- 🔍 VOIR LES POLITIQUES ACTUELLES SUR organizations
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'organizations';

-- 🔧 SUPPRIMER LES ANCIENNES POLITIQUES DE SUPPRESSION
DROP POLICY IF EXISTS "Users can delete their organizations" ON organizations;
DROP POLICY IF EXISTS "Enable delete for organization owners" ON organizations;
DROP POLICY IF EXISTS "Allow organization delete" ON organizations;

-- ✅ CRÉER UNE NOUVELLE POLITIQUE DE SUPPRESSION
-- Permet à l'utilisateur de supprimer une organisation s'il en est membre
CREATE POLICY "Enable delete access for organization members"
ON organizations
FOR DELETE
TO authenticated
USING (
    auth.uid() IN (
        SELECT user_id 
        FROM user_profiles 
        WHERE id = auth.uid()
    )
);

-- 🔧 S'ASSURER QUE RLS EST ACTIVÉ
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- ✅ VÉRIFIER LES NOUVELLES POLITIQUES
SELECT 
    policyname,
    cmd as command,
    permissive,
    CASE 
        WHEN cmd = 'DELETE' THEN '✅ Suppression autorisée'
        ELSE cmd::text
    END as status
FROM pg_policies
WHERE tablename = 'organizations';
