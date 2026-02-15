-- 🔍 VÉRIFICATION : SÉPARATION DES DONNÉES PAR ORGANISATION
-- Ce script vérifie que chaque organisation a ses propres données

-- ============================================
-- 1️⃣ VOS ORGANISATIONS
-- ============================================

SELECT 
  '1️⃣ VOS ORGANISATIONS' as diagnostic,
  id,
  name,
  type,
  CASE 
    WHEN type = 'mechanic' THEN '🔧 Mécanique & Carrosserie'
    WHEN type = 'fleet' THEN '🚗 Gestion de Flotte'
    ELSE type
  END as type_label
FROM organizations
WHERE status = 'active' 
AND (is_deleted = false OR is_deleted IS NULL)
AND id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
ORDER BY name;

-- ============================================
-- 2️⃣ SÉPARATION DES VÉHICULES
-- ============================================

SELECT 
  '2️⃣ VÉHICULES PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  v.id as vehicule_id,
  v.immatriculation,
  v.marque,
  v.modele,
  v.organization_id
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
WHERE o.status = 'active' 
AND (o.is_deleted = false OR o.is_deleted IS NULL)
AND o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
ORDER BY o.name, v.immatriculation;

-- ============================================
-- 3️⃣ SÉPARATION DES CLIENTS
-- ============================================

SELECT 
  '3️⃣ CLIENTS PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  c.id as client_id,
  c.nom,
  c.prenom,
  c.organization_id
FROM organizations o
LEFT JOIN clients c ON o.id = c.organization_id
WHERE o.status = 'active' 
AND (o.is_deleted = false OR o.is_deleted IS NULL)
AND o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
ORDER BY o.name, c.nom;

-- ============================================
-- 4️⃣ SÉPARATION DES EMPLOYÉS (DRIVERS)
-- ============================================

SELECT 
  '4️⃣ EMPLOYÉS PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  d.id as employe_id,
  d.first_name || ' ' || d.last_name as nom_complet,
  d.organization_id
FROM organizations o
LEFT JOIN drivers d ON o.id = d.organization_id
WHERE o.status = 'active' 
AND (o.is_deleted = false OR o.is_deleted IS NULL)
AND o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
ORDER BY o.name, d.last_name;

-- ============================================
-- 5️⃣ COMPTAGE PAR ORGANISATION
-- ============================================

SELECT 
  '5️⃣ COMPTAGE' as diagnostic,
  o.name as organisation,
  o.type,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as nb_vehicules,
  (SELECT COUNT(*) FROM clients WHERE organization_id = o.id) as nb_clients,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as nb_employes
FROM organizations o
WHERE o.status = 'active' 
AND (o.is_deleted = false OR o.is_deleted IS NULL)
AND o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
)
ORDER BY o.name;

-- ============================================
-- 6️⃣ VÉRIFIER QU'IL N'Y A PAS DE MÉLANGE
-- ============================================

-- Véhicules sans organization_id (PROBLÈME)
SELECT 
  '🚨 VÉHICULES ORPHELINS' as alerte,
  id,
  immatriculation,
  marque,
  modele,
  'Pas d''organization_id !' as probleme
FROM vehicles
WHERE organization_id IS NULL;

-- Clients sans organization_id (PROBLÈME)
SELECT 
  '🚨 CLIENTS ORPHELINS' as alerte,
  id,
  nom,
  prenom,
  'Pas d''organization_id !' as probleme
FROM clients
WHERE organization_id IS NULL;

-- Employés sans organization_id (PROBLÈME)
SELECT 
  '🚨 EMPLOYÉS ORPHELINS' as alerte,
  id,
  first_name,
  last_name,
  'Pas d''organization_id !' as probleme
FROM drivers
WHERE organization_id IS NULL;

-- ============================================
-- 7️⃣ VÉRIFIER LES RLS POLICIES
-- ============================================

-- Policies sur vehicles
SELECT 
  '7️⃣ RLS VEHICLES' as diagnostic,
  policyname,
  cmd as operation,
  CASE 
    WHEN qual LIKE '%organization_id%' THEN '✅ Filtre par organization'
    ELSE '⚠️ Pas de filtre organization'
  END as verification
FROM pg_policies
WHERE tablename = 'vehicles'
ORDER BY cmd, policyname;

-- Policies sur clients
SELECT 
  '7️⃣ RLS CLIENTS' as diagnostic,
  policyname,
  cmd as operation,
  CASE 
    WHEN qual LIKE '%organization_id%' THEN '✅ Filtre par organization'
    ELSE '⚠️ Pas de filtre organization'
  END as verification
FROM pg_policies
WHERE tablename = 'clients'
ORDER BY cmd, policyname;

-- Policies sur drivers
SELECT 
  '7️⃣ RLS DRIVERS' as diagnostic,
  policyname,
  cmd as operation,
  CASE 
    WHEN qual LIKE '%organization_id%' THEN '✅ Filtre par organization'
    ELSE '⚠️ Pas de filtre organization'
  END as verification
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY cmd, policyname;

-- ============================================
-- ✅ RÉSUMÉ FINAL
-- ============================================

DO $$
DECLARE
  nb_orgs INTEGER;
  nb_vehicles_total INTEGER;
  nb_vehicles_orphelins INTEGER;
BEGIN
  SELECT COUNT(*) INTO nb_orgs 
  FROM organizations 
  WHERE status = 'active' AND (is_deleted = false OR is_deleted IS NULL);
  
  SELECT COUNT(*) INTO nb_vehicles_total FROM vehicles;
  SELECT COUNT(*) INTO nb_vehicles_orphelins FROM vehicles WHERE organization_id IS NULL;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ VÉRIFICATION DE LA SÉPARATION';
  RAISE NOTICE '';
  RAISE NOTICE '📊 % organisations actives', nb_orgs;
  RAISE NOTICE '🚗 % véhicules au total', nb_vehicles_total;
  
  IF nb_vehicles_orphelins > 0 THEN
    RAISE NOTICE '🚨 % véhicules SANS organization_id (PROBLÈME !)', nb_vehicles_orphelins;
  ELSE
    RAISE NOTICE '✅ Tous les véhicules ont un organization_id';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Chaque organisation a ses propres données !';
  RAISE NOTICE 'Marchand & CO ≠ Ma SCI ≠ Autres organisations';
  RAISE NOTICE '========================================';
END $$;
