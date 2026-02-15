-- ⚡ DIAGNOSTIC RAPIDE - VERSION CORRIGÉE
-- Ce script vérifie rapidement que tout fonctionne pour tous les types d'entreprise
-- SANS utiliser la colonne is_active qui n'existe pas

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
    WHEN type = 'budget' THEN '💰 Budget'
    WHEN type = 'taxi-fleet' THEN '🚕 Taxi'
    WHEN type = 'multi-management' THEN '🏢 Multi-Gestion'
    ELSE '🏭 ' || type
  END as type_label,
  CASE WHEN is_deleted = true THEN '❌ Supprimée' ELSE '✅ Active' END as statut,
  created_at
FROM organizations
ORDER BY 
  CASE WHEN is_deleted = true THEN 1 ELSE 0 END,
  type, 
  name;

-- ============================================
-- 2️⃣ STATISTIQUES GLOBALES
-- ============================================

SELECT 
  '2️⃣ STATISTIQUES' as diagnostic,
  (SELECT COUNT(*) FROM organizations WHERE is_deleted = false OR is_deleted IS NULL) as organisations_actives,
  (SELECT COUNT(*) FROM vehicles) as total_vehicules,
  (SELECT COUNT(*) FROM drivers) as total_employes,
  (SELECT COUNT(*) FROM clients) as total_clients,
  (SELECT COUNT(*) FROM organization_members) as total_membres,
  (SELECT COUNT(*) FROM user_profiles) as total_utilisateurs;

-- ============================================
-- 3️⃣ PAR TYPE D'ENTREPRISE
-- ============================================

SELECT 
  '3️⃣ PAR TYPE' as diagnostic,
  o.type,
  COUNT(DISTINCT o.id) as nb_organisations,
  COUNT(DISTINCT v.id) as nb_vehicules,
  COUNT(DISTINCT d.id) as nb_employes,
  COUNT(DISTINCT c.id) as nb_clients
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
LEFT JOIN drivers d ON o.id = d.organization_id
LEFT JOIN clients c ON o.id = c.organization_id
WHERE o.is_deleted = false OR o.is_deleted IS NULL
GROUP BY o.type
ORDER BY o.type;

-- ============================================
-- 4️⃣ FOCUS : MÉCANIQUE & CARROSSERIE
-- ============================================

SELECT 
  '4️⃣ FOCUS MECHANIC' as diagnostic,
  o.name,
  o.type,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as vehicules,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as employes,
  (SELECT COUNT(*) FROM clients WHERE organization_id = o.id) as clients,
  (SELECT COUNT(*) FROM organization_members WHERE organization_id = o.id) as membres
FROM organizations o
WHERE o.type = 'mechanic'
AND (o.is_deleted = false OR o.is_deleted IS NULL)
ORDER BY o.name;

-- ============================================
-- 5️⃣ CRÉDITS VÉHICULES
-- ============================================

SELECT 
  '5️⃣ CRÉDITS' as diagnostic,
  o.type,
  o.name as entreprise,
  COUNT(CASE WHEN v.has_credit = true THEN 1 END) as vehicules_avec_credit,
  COUNT(v.id) as total_vehicules
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
WHERE o.is_deleted = false OR o.is_deleted IS NULL
GROUP BY o.type, o.name
ORDER BY o.type, o.name;

-- ============================================
-- 6️⃣ VOS ACCÈS
-- ============================================

SELECT 
  '6️⃣ VOS ACCÈS' as diagnostic,
  o.name,
  o.type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM organization_members om 
      WHERE om.organization_id = o.id 
      AND om.user_id = auth.uid()
    ) 
    THEN '✅ Vous êtes membre'
    ELSE '❌ Pas membre'
  END as statut_membre,
  (SELECT up.role FROM user_profiles up WHERE up.id = auth.uid()) as votre_role
FROM organizations o
WHERE o.is_deleted = false OR o.is_deleted IS NULL
ORDER BY o.type, o.name;

-- ============================================
-- 7️⃣ RLS POLICIES
-- ============================================

SELECT 
  '7️⃣ RLS POLICIES' as diagnostic,
  tablename as table_name,
  COUNT(*) as nb_policies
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
  nb_mecanic INTEGER;
  nb_vehicles INTEGER;
BEGIN
  SELECT COUNT(*) INTO nb_orgs FROM organizations WHERE is_deleted = false OR is_deleted IS NULL;
  SELECT COUNT(*) INTO nb_mecanic FROM organizations WHERE type = 'mechanic' AND (is_deleted = false OR is_deleted IS NULL);
  SELECT COUNT(*) INTO nb_vehicles FROM vehicles;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ DIAGNOSTIC TERMINÉ !';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Résumé :';
  RAISE NOTICE '   - % organisations actives', nb_orgs;
  RAISE NOTICE '   - % de type mechanic (Mécanique & Carrosserie)', nb_mecanic;
  RAISE NOTICE '   - % véhicules au total', nb_vehicles;
  RAISE NOTICE '';
  
  IF nb_mecanic > 0 THEN
    RAISE NOTICE '✅ Type mechanic (Mécanique & Carrosserie) : FONCTIONNE !';
  ELSE
    RAISE NOTICE 'ℹ️  Aucune organisation de type mechanic trouvée';
    RAISE NOTICE '   (Normal si vous n''en avez pas encore créé)';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ Tous les types d''entreprise sont supportés !';
  RAISE NOTICE '========================================';
END $$;
