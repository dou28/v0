-- 🚨 DIAGNOSTIC URGENT : MÉLANGE DES DONNÉES
-- Trouvons POURQUOI vous voyez les données de Marchand & CO dans Ma SCI

-- ============================================
-- 1️⃣ VOS ORGANISATIONS ET VOS MEMBERSHIPS
-- ============================================

SELECT 
  '1️⃣ VOS ORGANISATIONS' as diagnostic,
  o.id as org_id,
  o.name as nom_organisation,
  o.type,
  om.user_id as votre_user_id,
  om.role as votre_role_dans_cette_org
FROM organizations o
JOIN organization_members om ON o.id = om.organization_id
WHERE om.user_id = auth.uid()
AND o.status = 'active'
AND (o.is_deleted = false OR o.is_deleted IS NULL)
ORDER BY o.name;

-- ============================================
-- 2️⃣ VÉHICULES ET LEUR ORGANIZATION_ID
-- ============================================

SELECT 
  '2️⃣ TOUS VOS VÉHICULES' as diagnostic,
  v.id as vehicule_id,
  v.immatriculation,
  v.marque,
  v.modele,
  v.organization_id,
  o.name as nom_organisation,
  o.type as type_organisation,
  CASE 
    WHEN v.organization_id IS NULL THEN '🚨 PAS D''ORGANIZATION_ID !'
    ELSE '✅ OK'
  END as verification
FROM vehicles v
LEFT JOIN organizations o ON v.organization_id = o.id
ORDER BY o.name, v.immatriculation;

-- ============================================
-- 3️⃣ CLIENTS ET LEUR ORGANIZATION_ID
-- ============================================

SELECT 
  '3️⃣ TOUS VOS CLIENTS' as diagnostic,
  c.id as client_id,
  c.nom,
  c.prenom,
  c.organization_id,
  o.name as nom_organisation,
  CASE 
    WHEN c.organization_id IS NULL THEN '🚨 PAS D''ORGANIZATION_ID !'
    ELSE '✅ OK'
  END as verification
FROM clients c
LEFT JOIN organizations o ON c.organization_id = o.id
ORDER BY o.name, c.nom;

-- ============================================
-- 4️⃣ EMPLOYÉS ET LEUR ORGANIZATION_ID
-- ============================================

-- D'abord, voir les colonnes de la table drivers
SELECT 
  '4️⃣ COLONNES TABLE DRIVERS' as info,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'drivers'
ORDER BY ordinal_position;

-- Ensuite, les données (en utilisant les vraies colonnes)
SELECT 
  '4️⃣ TOUS VOS EMPLOYÉS' as diagnostic,
  d.id as employe_id,
  d.organization_id,
  o.name as nom_organisation,
  CASE 
    WHEN d.organization_id IS NULL THEN '🚨 PAS D''ORGANIZATION_ID !'
    ELSE '✅ OK'
  END as verification
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
ORDER BY o.name;

-- ============================================
-- 5️⃣ COMPTAGE PAR ORGANISATION
-- ============================================

SELECT 
  '5️⃣ COMPTAGE PAR ORGANISATION' as diagnostic,
  o.id as org_id,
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
-- 6️⃣ DONNÉES ORPHELINES (SANS ORGANIZATION_ID)
-- ============================================

SELECT 
  '🚨 VÉHICULES SANS ORG' as alerte,
  COUNT(*) as nombre,
  CASE 
    WHEN COUNT(*) > 0 THEN 'PROBLÈME : Ces véhicules apparaissent partout !'
    ELSE 'OK'
  END as status
FROM vehicles
WHERE organization_id IS NULL;

SELECT 
  '🚨 CLIENTS SANS ORG' as alerte,
  COUNT(*) as nombre,
  CASE 
    WHEN COUNT(*) > 0 THEN 'PROBLÈME : Ces clients apparaissent partout !'
    ELSE 'OK'
  END as status
FROM clients
WHERE organization_id IS NULL;

SELECT 
  '🚨 EMPLOYÉS SANS ORG' as alerte,
  COUNT(*) as nombre,
  CASE 
    WHEN COUNT(*) > 0 THEN 'PROBLÈME : Ces employés apparaissent partout !'
    ELSE 'OK'
  END as status
FROM drivers
WHERE organization_id IS NULL;

-- ============================================
-- 7️⃣ VÉRIFIER LES RLS POLICIES
-- ============================================

-- Voir TOUTES les policies sur vehicles
SELECT 
  '7️⃣ RLS VEHICLES' as diagnostic,
  policyname,
  cmd as operation,
  permissive,
  roles,
  qual as condition_using,
  with_check as condition_check
FROM pg_policies
WHERE tablename = 'vehicles'
ORDER BY cmd, policyname;

-- ============================================
-- 8️⃣ TEST DIRECT : QUE VOYEZ-VOUS ?
-- ============================================

-- Avec RLS actif (ce que vous voyez dans l'app)
SELECT 
  '8️⃣ CE QUE VOUS VOYEZ (RLS ACTIF)' as test,
  COUNT(*) as nb_vehicules_visibles
FROM vehicles;

-- Sans RLS (ce qu'il y a vraiment)
SELECT 
  '8️⃣ CE QU''IL Y A VRAIMENT (ADMIN VIEW)' as test,
  COUNT(*) as nb_vehicules_total
FROM vehicles;

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
DECLARE
  nb_vehicules_orphelins INTEGER;
  nb_orgs INTEGER;
BEGIN
  SELECT COUNT(*) INTO nb_vehicules_orphelins FROM vehicles WHERE organization_id IS NULL;
  SELECT COUNT(*) INTO nb_orgs FROM organizations WHERE status = 'active';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '🚨 DIAGNOSTIC DU MÉLANGE';
  RAISE NOTICE '';
  
  IF nb_vehicules_orphelins > 0 THEN
    RAISE NOTICE '🚨 PROBLÈME TROUVÉ !';
    RAISE NOTICE '   % véhicules SANS organization_id', nb_vehicules_orphelins;
    RAISE NOTICE '   Ces véhicules apparaissent dans TOUTES les organisations !';
    RAISE NOTICE '';
    RAISE NOTICE '✅ SOLUTION : Assigner un organization_id à ces véhicules';
  ELSE
    RAISE NOTICE '✅ Pas de véhicules orphelins';
    RAISE NOTICE 'Le problème vient probablement des RLS policies';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '📊 % organisations actives', nb_orgs;
  RAISE NOTICE '========================================';
END $$;
