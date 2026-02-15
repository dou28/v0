-- ====================================
-- CORRIGER LES PERMISSIONS DE SUPPRESSION (VERSION PROPRE)
-- ====================================

-- 1️⃣ SUPPRIMER TOUTES LES POLITIQUES DE SUPPRESSION EXISTANTES
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'organizations' 
        AND cmd = 'DELETE'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON organizations', r.policyname);
        RAISE NOTICE 'Supprimé: %', r.policyname;
    END LOOP;
END $$;

-- 2️⃣ CRÉER LA NOUVELLE POLITIQUE
CREATE POLICY "Enable delete for authenticated users"
ON organizations
FOR DELETE
TO authenticated
USING (true);

-- 3️⃣ S'ASSURER QUE RLS EST ACTIVÉ
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- 4️⃣ VÉRIFIER LES POLITIQUES
SELECT 
    policyname,
    cmd as command,
    CASE 
        WHEN cmd = 'DELETE' THEN '✅ Suppression autorisée'
        WHEN cmd = 'SELECT' THEN '👁️ Lecture'
        WHEN cmd = 'INSERT' THEN '➕ Création'
        WHEN cmd = 'UPDATE' THEN '✏️ Modification'
        ELSE cmd::text
    END as status
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY cmd;

-- ✅ TERMINÉ !
