-- 🚗 TEST SIMPLE : Modification Véhicule
-- Script de 10 lignes pour tester la modification de couleur d'un véhicule
-- Si ça échoue, vérifie la politique RLS UPDATE sur vehicles

-- 1. Vérifier qu'on a au moins un véhicule
DO $$
DECLARE
  vehicle_count INTEGER;
  test_vehicle_id UUID;
  old_color TEXT;
BEGIN
  -- Compter les véhicules
  SELECT COUNT(*) INTO vehicle_count FROM vehicles;
  
  IF vehicle_count = 0 THEN
    RAISE NOTICE '❌ Aucun véhicule trouvé pour tester';
    RETURN;
  END IF;
  
  -- Récupérer le premier véhicule
  SELECT id, couleur INTO test_vehicle_id, old_color 
  FROM vehicles 
  LIMIT 1;
  
  RAISE NOTICE '✅ Véhicule trouvé: % (couleur actuelle: %)', test_vehicle_id, COALESCE(old_color, 'NULL');
  
  -- Tenter la modification (sera bloqué par RLS si problème de permissions)
  UPDATE vehicles 
  SET couleur = 'TEST_COLOR_' || EXTRACT(EPOCH FROM NOW())::TEXT
  WHERE id = test_vehicle_id;
  
  -- Vérifier si la modification a réussi
  IF FOUND THEN
    RAISE NOTICE '✅ Modification réussie !';
    
    -- Restaurer la couleur originale
    UPDATE vehicles 
    SET couleur = old_color
    WHERE id = test_vehicle_id;
    
    RAISE NOTICE '✅ Couleur restaurée';
  ELSE
    RAISE NOTICE '❌ Modification échouée (vérifier RLS UPDATE)';
  END IF;
  
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE '❌ ERREUR 42501: Permission refusée - Vérifier politique RLS UPDATE';
  WHEN OTHERS THEN
    RAISE NOTICE '❌ ERREUR: %', SQLERRM;
END $$;

-- 2. Vérifier les politiques RLS sur vehicles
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
WHERE tablename = 'vehicles'
ORDER BY policyname;

-- 3. Si la politique UPDATE manque ou est trop restrictive, créer/corriger :
-- Exemple de politique UPDATE permissive (à adapter selon vos besoins) :
/*
DROP POLICY IF EXISTS "Allow authenticated users to update vehicles" ON vehicles;
CREATE POLICY "Allow authenticated users to update vehicles" 
ON vehicles 
FOR UPDATE 
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');
*/
