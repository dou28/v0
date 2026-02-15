-- 🔧 FIX RLS : Politique UPDATE pour vehicles
-- Ce script corrige la politique RLS UPDATE si elle bloque les modifications

-- 1. Supprimer les anciennes politiques UPDATE (si elles existent)
DROP POLICY IF EXISTS "Allow authenticated users to update vehicles" ON vehicles;
DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;
DROP POLICY IF EXISTS "Access vehicles" ON vehicles;

-- 2. Créer une politique UPDATE claire et permissive
-- Cette politique permet à tous les utilisateurs authentifiés de modifier les véhicules
CREATE POLICY "Allow authenticated users to update vehicles" 
ON vehicles 
FOR UPDATE 
USING (
  -- Permettre si l'utilisateur est authentifié
  auth.role() = 'authenticated'
)
WITH CHECK (
  -- Vérifier que l'utilisateur reste authentifié après la modification
  auth.role() = 'authenticated'
);

-- 3. S'assurer que SELECT et INSERT fonctionnent aussi
CREATE POLICY IF NOT EXISTS "Allow authenticated users to select vehicles" 
ON vehicles 
FOR SELECT 
USING (auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Allow authenticated users to insert vehicles" 
ON vehicles 
FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');

-- 4. Vérification : Lister toutes les politiques sur vehicles
SELECT 
  policyname,
  cmd as operation,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies 
WHERE tablename = 'vehicles'
ORDER BY cmd, policyname;

-- 5. Test rapide (à exécuter en tant qu'utilisateur authentifié)
-- Cette requête devrait fonctionner si les politiques sont correctes :
/*
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM vehicles LIMIT 1
    ) THEN '✅ SELECT OK'
    ELSE '❌ SELECT ÉCHOUÉ'
  END as select_test,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM vehicles 
      WHERE id IN (SELECT id FROM vehicles LIMIT 1)
      FOR UPDATE
    ) THEN '✅ UPDATE OK (permissions)'
    ELSE '❌ UPDATE ÉCHOUÉ (vérifier RLS)'
  END as update_test;
*/
