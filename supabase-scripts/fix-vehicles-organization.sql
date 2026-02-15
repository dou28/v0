-- =========================================
-- FIX : Assigner les véhicules/chauffeurs à Marchand & CO
-- Date : 11 Janvier 2026
-- =========================================

-- 1. Trouver l'ID de Marchand & CO
DO $$
DECLARE
  marchand_id UUID;
  vehicle_count INTEGER;
  driver_count INTEGER;
BEGIN
  -- Récupérer l'ID de Marchand & CO
  SELECT id INTO marchand_id
  FROM organizations
  WHERE name ILIKE '%marchand%'
  LIMIT 1;
  
  IF marchand_id IS NULL THEN
    RAISE NOTICE '❌ Organisation "Marchand & CO" non trouvée !';
    RAISE NOTICE 'Organisations disponibles :';
    FOR vehicle_count IN 
      SELECT 1 FROM organizations
    LOOP
      RAISE NOTICE '  - %', (SELECT name FROM organizations OFFSET vehicle_count - 1 LIMIT 1);
    END LOOP;
    RETURN;
  END IF;
  
  RAISE NOTICE '✅ Organisation trouvée : Marchand & CO (ID: %)', marchand_id;
  
  -- Vérifier les véhicules
  SELECT COUNT(*) INTO vehicle_count FROM vehicles;
  RAISE NOTICE '📊 Total véhicules dans la base : %', vehicle_count;
  
  SELECT COUNT(*) INTO driver_count 
  FROM vehicles 
  WHERE organization_id = marchand_id;
  RAISE NOTICE '📊 Véhicules déjà assignés à Marchand & CO : %', driver_count;
  
  -- Assigner les véhicules SANS organization_id à Marchand & CO
  UPDATE vehicles
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  GET DIAGNOSTICS driver_count = ROW_COUNT;
  RAISE NOTICE '✅ % véhicules assignés à Marchand & CO', driver_count;
  
  -- Vérifier les chauffeurs
  SELECT COUNT(*) INTO vehicle_count FROM drivers;
  RAISE NOTICE '📊 Total chauffeurs dans la base : %', vehicle_count;
  
  SELECT COUNT(*) INTO driver_count 
  FROM drivers 
  WHERE organization_id = marchand_id;
  RAISE NOTICE '📊 Chauffeurs déjà assignés à Marchand & CO : %', driver_count;
  
  -- Assigner les chauffeurs SANS organization_id à Marchand & CO
  UPDATE drivers
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  GET DIAGNOSTICS driver_count = ROW_COUNT;
  RAISE NOTICE '✅ % chauffeurs assignés à Marchand & CO', driver_count;
  
  -- Assigner les clients aussi
  UPDATE clients
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  GET DIAGNOSTICS driver_count = ROW_COUNT;
  RAISE NOTICE '✅ % clients assignés à Marchand & CO', driver_count;
  
END $$;

-- 2. Vérifier le résultat final
SELECT 
  '🏢 RÉSUMÉ PAR ORGANISATION' as info,
  o.name as organisation,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as véhicules,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as chauffeurs,
  (SELECT COUNT(*) FROM clients WHERE organization_id = o.id) as clients
FROM organizations o
ORDER BY o.name;

-- 3. Lister les véhicules de Marchand & CO
SELECT 
  '🚗 VÉHICULES MARCHAND & CO' as info,
  v.*
FROM vehicles v
JOIN organizations o ON o.id = v.organization_id
WHERE o.name ILIKE '%marchand%';

-- 4. Lister les chauffeurs de Marchand & CO
SELECT 
  '👤 CHAUFFEURS MARCHAND & CO' as info,
  d.*
FROM drivers d
JOIN organizations o ON o.id = d.organization_id
WHERE o.name ILIKE '%marchand%';

SELECT '✅ VÉHICULES ET CHAUFFEURS ASSIGNÉS À MARCHAND & CO !' as status;
