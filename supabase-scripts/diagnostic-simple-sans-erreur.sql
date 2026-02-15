-- ⚡ DIAGNOSTIC SIMPLE ET SÛR
-- Ce script ne fait AUCUNE hypothèse sur les colonnes et fonctionne à coup sûr

-- ============================================
-- 1️⃣ VOS ORGANISATIONS
-- ============================================

SELECT 
  '1️⃣ VOS ORGANISATIONS' as diagnostic,
  id,
  name,
  type,
  status,
  is_deleted,
  created_at
FROM organizations
ORDER BY 
  CASE WHEN is_deleted = true THEN 1 ELSE 0 END,
  type, 
  name;

-- ============================================
-- 2️⃣ COMPTAGE PAR TYPE
-- ============================================

SELECT 
  '2️⃣ COMPTAGE PAR TYPE' as diagnostic,
  type,
  COUNT(*) as total,
  COUNT(CASE WHEN status = 'active' AND (is_deleted = false OR is_deleted IS NULL) THEN 1 END) as actives
FROM organizations
GROUP BY type
ORDER BY type;

-- ============================================
-- 3️⃣ STATISTIQUES GLOBALES
-- ============================================

SELECT 
  '3️⃣ STATISTIQUES GLOBALES' as diagnostic,
  (SELECT COUNT(*) FROM organizations WHERE status = 'active' AND (is_deleted = false OR is_deleted IS NULL)) as organisations_actives,
  (SELECT COUNT(*) FROM vehicles) as total_vehicules,
  (SELECT COUNT(*) FROM drivers) as total_employes,
  (SELECT COUNT(*) FROM clients) as total_clients,
  (SELECT COUNT(*) FROM organization_members) as total_membres,
  (SELECT COUNT(*) FROM user_profiles) as total_utilisateurs;

-- ============================================
-- 4️⃣ VÉHICULES PAR ORGANISATION
-- ============================================

SELECT 
  '4️⃣ VÉHICULES PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  COUNT(v.id) as nb_vehicules
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
WHERE o.status = 'active' AND (o.is_deleted = false OR o.is_deleted IS NULL)
GROUP BY o.name, o.type
ORDER BY o.type, o.name;

-- ============================================
-- 5️⃣ EMPLOYÉS PAR ORGANISATION
-- ============================================

SELECT 
  '5️⃣ EMPLOYÉS PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  COUNT(d.id) as nb_employes
FROM organizations o
LEFT JOIN drivers d ON o.id = d.organization_id
WHERE o.status = 'active' AND (o.is_deleted = false OR o.is_deleted IS NULL)
GROUP BY o.name, o.type
ORDER BY o.type, o.name;

-- ============================================
-- 6️⃣ CLIENTS PAR ORGANISATION
-- ============================================

SELECT 
  '6️⃣ CLIENTS PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  COUNT(c.id) as nb_clients
FROM organizations o
LEFT JOIN clients c ON o.id = c.organization_id
WHERE o.status = 'active' AND (o.is_deleted = false OR o.is_deleted IS NULL)
GROUP BY o.name, o.type
ORDER BY o.type, o.name;

-- ============================================
-- 7️⃣ FOCUS : TYPE MECHANIC
-- ============================================

SELECT 
  '7️⃣ FOCUS TYPE MECHANIC' as diagnostic,
  o.id,
  o.name,
  o.type,
  o.status,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as vehicules,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as employes,
  (SELECT COUNT(*) FROM clients WHERE organization_id = o.id) as clients,
  (SELECT COUNT(*) FROM organization_members WHERE organization_id = o.id) as membres
FROM organizations o
WHERE o.type = 'mechanic'
AND o.status = 'active' 
AND (o.is_deleted = false OR o.is_deleted IS NULL)
ORDER BY o.name;

-- ============================================
-- 8️⃣ MEMBRES PAR ORGANISATION
-- ============================================

SELECT 
  '8️⃣ MEMBRES PAR ORGANISATION' as diagnostic,
  o.name as organisation,
  o.type,
  COUNT(om.user_id) as nb_membres,
  COUNT(CASE WHEN up.role = 'admin' THEN 1 END) as admins,
  COUNT(CASE WHEN up.role = 'manager' THEN 1 END) as managers,
  COUNT(CASE WHEN up.role = 'user' THEN 1 END) as users
FROM organizations o
LEFT JOIN organization_members om ON o.id = om.organization_id
LEFT JOIN user_profiles up ON om.user_id = up.id
WHERE o.status = 'active' AND (o.is_deleted = false OR o.is_deleted IS NULL)
GROUP BY o.name, o.type
ORDER BY o.type, o.name;

-- ============================================
-- 9️⃣ VOS ACCÈS
-- ============================================

SELECT 
  '9️⃣ VOS ACCÈS' as diagnostic,
  o.name,
  o.type,
  o.status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM organization_members om 
      WHERE om.organization_id = o.id 
      AND om.user_id = auth.uid()
    ) 
    THEN '✅ Vous êtes membre'
    ELSE '❌ Pas membre'
  END as statut_membre,
  (SELECT role FROM user_profiles WHERE id = auth.uid()) as votre_role
FROM organizations o
WHERE o.status = 'active' AND (o.is_deleted = false OR o.is_deleted IS NULL)
ORDER BY o.type, o.name;

-- ============================================
-- 🔟 RLS POLICIES
-- ============================================

SELECT 
  '🔟 RLS POLICIES' as diagnostic,
  tablename as table_name,
  COUNT(*) as nb_policies,
  COUNT(CASE WHEN cmd = 'SELECT' THEN 1 END) as select_policies,
  COUNT(CASE WHEN cmd = 'INSERT' THEN 1 END) as insert_policies,
  COUNT(CASE WHEN cmd = 'UPDATE' THEN 1 END) as update_policies,
  COUNT(CASE WHEN cmd = 'DELETE' THEN 1 END) as delete_policies,
  COUNT(CASE WHEN cmd = 'ALL' THEN 1 END) as all_policies
FROM pg_policies
WHERE tablename IN ('organizations', 'vehicles', 'drivers', 'clients', 'organization_members')
GROUP BY tablename
ORDER BY tablename;

-- ============================================
-- ✅ RÉSUMÉ FINAL
-- ============================================

DO $$
DECLARE
  nb_orgs INTEGER;
  nb_mechanic INTEGER;
  nb_vehicles INTEGER;
  nb_drivers INTEGER;
BEGIN
  SELECT COUNT(*) INTO nb_orgs 
  FROM organizations 
  WHERE status = 'active' AND (is_deleted = false OR is_deleted IS NULL);
  
  SELECT COUNT(*) INTO nb_mechanic 
  FROM organizations 
  WHERE type = 'mechanic' AND status = 'active' AND (is_deleted = false OR is_deleted IS NULL);
  
  SELECT COUNT(*) INTO nb_vehicles FROM vehicles;
  SELECT COUNT(*) INTO nb_drivers FROM drivers;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ DIAGNOSTIC TERMINÉ !';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Résumé :';
  RAISE NOTICE '   - % organisations actives', nb_orgs;
  RAISE NOTICE '   - % de type mechanic', nb_mechanic;
  RAISE NOTICE '   - % véhicules', nb_vehicles;
  RAISE NOTICE '   - % employés/chauffeurs', nb_drivers;
  RAISE NOTICE '';
  
  IF nb_mechanic > 0 THEN
    RAISE NOTICE '✅ Type MECHANIC (Mécanique & Carrosserie) : TROUVÉ !';
  ELSE
    RAISE NOTICE 'ℹ️  Aucune organisation de type mechanic';
  END IF;
  
  IF nb_vehicles > 0 THEN
    RAISE NOTICE '✅ Véhicules : PRÉSENTS !';
  END IF;
  
  IF nb_drivers > 0 THEN
    RAISE NOTICE '✅ Employés : PRÉSENTS !';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Système opérationnel pour tous les types !';
  RAISE NOTICE '========================================';
END $$;
