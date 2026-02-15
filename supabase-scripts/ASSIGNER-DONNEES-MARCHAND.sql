-- 📋 ASSIGNER TOUTES LES DONNÉES À "Marchand & CO"
-- Ce script assigne automatiquement toutes les données orphelines

-- ============================================
-- 1️⃣ TROUVER L'ID DE "Marchand & CO"
-- ============================================

DO $$
DECLARE
  marchand_id UUID;
BEGIN
  -- Récupérer l'ID de Marchand & CO
  SELECT id INTO marchand_id
  FROM organizations
  WHERE name ILIKE '%marchand%'
  LIMIT 1;

  IF marchand_id IS NULL THEN
    RAISE EXCEPTION '❌ Organisation "Marchand & CO" introuvable !';
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ Organisation trouvée : Marchand & CO';
  RAISE NOTICE '   ID : %', marchand_id;
  RAISE NOTICE '========================================';
  RAISE NOTICE '';

  -- ============================================
  -- 2️⃣ ASSIGNER LES VÉHICULES
  -- ============================================
  
  UPDATE vehicles
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  RAISE NOTICE '✅ Véhicules assignés : % véhicule(s)', 
    (SELECT COUNT(*) FROM vehicles WHERE organization_id = marchand_id);

  -- ============================================
  -- 3️⃣ ASSIGNER LES CHAUFFEURS
  -- ============================================
  
  UPDATE drivers
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  RAISE NOTICE '✅ Chauffeurs assignés : % chauffeur(s)', 
    (SELECT COUNT(*) FROM drivers WHERE organization_id = marchand_id);

  -- ============================================
  -- 4️⃣ ASSIGNER LES CLIENTS
  -- ============================================
  
  UPDATE clients
  SET organization_id = marchand_id
  WHERE organization_id IS NULL;
  
  RAISE NOTICE '✅ Clients assignés : % client(s)', 
    (SELECT COUNT(*) FROM clients WHERE organization_id = marchand_id);

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '🎉 ASSIGNATION TERMINÉE !';
  RAISE NOTICE '========================================';
  
END $$;

-- ============================================
-- 5️⃣ VÉRIFICATION FINALE
-- ============================================

SELECT 
  '📊 COMPTAGE PAR ORGANISATION' as resultat,
  o.name as organisation,
  o.type,
  COUNT(DISTINCT v.id) as nb_vehicules,
  COUNT(DISTINCT d.id) as nb_chauffeurs,
  COUNT(DISTINCT c.id) as nb_clients
FROM organizations o
LEFT JOIN vehicles v ON v.organization_id = o.id
LEFT JOIN drivers d ON d.organization_id = o.id
LEFT JOIN clients c ON c.organization_id = o.id
WHERE o.status = 'active' OR o.status IS NULL
GROUP BY o.id, o.name, o.type
ORDER BY o.name;

-- ============================================
-- 6️⃣ DÉTAIL DES DONNÉES ASSIGNÉES
-- ============================================

SELECT 
  '🚗 VÉHICULES' as type,
  v.immatriculation as col1,
  v.marque as col2,
  v.modele as col3,
  o.name as organisation
FROM vehicles v
JOIN organizations o ON v.organization_id = o.id

UNION ALL

SELECT 
  '👤 CHAUFFEURS' as type,
  d.nom as col1,
  d.prenom as col2,
  '' as col3,
  o.name as organisation
FROM drivers d
JOIN organizations o ON d.organization_id = o.id

ORDER BY organisation, type, col1;

-- ============================================
-- ✅ RÉSULTAT ATTENDU
-- ============================================
-- 
-- Marchand & CO :
--   - 1 véhicule ✅
--   - 1 chauffeur ✅
--   - X clients
--
-- Ma SCI :
--   - 0 véhicules ✅
--   - 0 chauffeurs ✅
--   - 0 clients ✅
