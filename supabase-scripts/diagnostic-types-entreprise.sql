-- 🔍 DIAGNOSTIC COMPLET : TYPES D'ENTREPRISE
-- Vérifie que tout fonctionne pour TOUS les types (mechanic, fleet, budget, etc.)

-- ============================================
-- 1️⃣ ORGANISATIONS PAR TYPE
-- ============================================

SELECT 
  '1️⃣ ORGANISATIONS PAR TYPE' as diagnostic,
  type,
  COUNT(*) as total,
  COUNT(CASE WHEN is_deleted = false OR is_deleted IS NULL THEN 1 END) as actives,
  COUNT(CASE WHEN is_deleted = true THEN 1 END) as supprimees
FROM organizations
GROUP BY type
ORDER BY total DESC;

-- Détail des organisations
SELECT 
  '📊 DÉTAIL ORGANISATIONS' as info,
  id,
  name,
  type,
  CASE 
    WHEN type = 'mechanic' THEN '🔧 Mécanique & Carrosserie'
    WHEN type = 'fleet' THEN '🚗 Gestion de Flotte'
    WHEN type = 'budget' THEN '💰 Budget'
    WHEN type = 'taxi-fleet' THEN '🚕 Taxi'
    ELSE type
  END as type_label,
  CASE WHEN is_deleted = true THEN '❌ Supprimée' ELSE '✅ Active' END as statut,
  created_at
FROM organizations
ORDER BY type, name;

-- ============================================
-- 2️⃣ MEMBRES PAR TYPE D'ENTREPRISE
-- ============================================

SELECT 
  '2️⃣ MEMBRES PAR TYPE' as diagnostic,
  o.type,
  COUNT(DISTINCT om.user_id) as total_membres,
  COUNT(DISTINCT CASE WHEN up.role = 'admin' THEN om.user_id END) as admins,
  COUNT(DISTINCT CASE WHEN up.role = 'manager' THEN om.user_id END) as managers,
  COUNT(DISTINCT CASE WHEN up.role = 'user' THEN om.user_id END) as users
FROM organizations o
LEFT JOIN organization_members om ON o.id = om.organization_id
LEFT JOIN user_profiles up ON om.user_id = up.id
WHERE o.is_deleted = false
GROUP BY o.type
ORDER BY total_membres DESC;

-- ============================================
-- 3️⃣ VÉHICULES PAR TYPE D'ENTREPRISE
-- ============================================

SELECT 
  '3️⃣ VÉHICULES PAR TYPE' as diagnostic,
  o.type,
  o.name as entreprise,
  COUNT(v.id) as total_vehicules
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
WHERE o.is_deleted = false
GROUP BY o.type, o.name
ORDER BY o.type, total_vehicules DESC;

-- Détail des véhicules pour chaque type
SELECT 
  '🚗 VÉHICULES DÉTAILLÉS' as info,
  o.type as type_entreprise,
  o.name as entreprise,
  v.make as marque,
  v.model as modele,
  v.year as annee,
  v.license_plate as immatriculation,
  v.created_at
FROM organizations o
JOIN vehicles v ON o.id = v.organization_id
WHERE o.is_deleted = false
ORDER BY o.type, o.name, v.created_at DESC;

-- ============================================
-- 4️⃣ CHAUFFEURS PAR TYPE D'ENTREPRISE
-- ============================================

SELECT 
  '4️⃣ CHAUFFEURS PAR TYPE' as diagnostic,
  o.type,
  o.name as entreprise,
  COUNT(d.id) as total_chauffeurs
FROM organizations o
LEFT JOIN drivers d ON o.id = d.organization_id
WHERE o.is_deleted = false
GROUP BY o.type, o.name
ORDER BY o.type, total_chauffeurs DESC;

-- ============================================
-- 5️⃣ ACCÈS RLS PAR TYPE
-- ============================================

-- Vérifier que l'utilisateur actuel peut voir ses organisations
SELECT 
  '5️⃣ MES ORGANISATIONS' as test,
  o.id,
  o.name,
  o.type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM organization_members om 
      WHERE om.organization_id = o.id 
      AND om.user_id = auth.uid()
    ) 
    THEN '✅ Membre'
    ELSE '❌ Non membre'
  END as statut_membre
FROM organizations o
WHERE o.is_deleted = false
ORDER BY o.type, o.name;

-- ============================================
-- 6️⃣ TEST D'ACCÈS AUX DONNÉES PAR TYPE
-- ============================================

-- Pour chaque type, vérifier si l'utilisateur peut accéder aux données
WITH mes_orgs AS (
  SELECT DISTINCT o.id, o.name, o.type
  FROM organizations o
  JOIN organization_members om ON o.id = om.organization_id
  WHERE om.user_id = auth.uid()
  AND o.is_deleted = false
)
SELECT 
  '6️⃣ ACCÈS AUX DONNÉES' as diagnostic,
  mo.type,
  mo.name,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = mo.id) as vehicules_accessibles,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = mo.id) as chauffeurs_accessibles,
  (SELECT COUNT(*) FROM organization_members WHERE organization_id = mo.id) as membres_visibles
FROM mes_orgs mo
ORDER BY mo.type, mo.name;

-- ============================================
-- 7️⃣ VÉRIFICATION SPÉCIFIQUE : MECHANIC
-- ============================================

SELECT 
  '7️⃣ FOCUS : MÉCANIQUE & CARROSSERIE' as diagnostic,
  o.name,
  o.type,
  CASE WHEN o.is_deleted = true THEN '❌ Supprimée' ELSE '✅ Active' END as statut,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as vehicules,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as employes,
  (SELECT COUNT(*) FROM organization_members WHERE organization_id = o.id) as membres
FROM organizations o
WHERE o.type = 'mechanic'
AND (o.is_deleted = false OR o.is_deleted IS NULL);

-- ============================================
-- 8️⃣ VÉRIFICATION DES RLS POLICIES
-- ============================================

-- Policies sur organizations
SELECT 
  '8️⃣ RLS ORGANIZATIONS' as diagnostic,
  policyname,
  cmd as operation,
  qual as using_condition,
  with_check as check_condition
FROM pg_policies
WHERE tablename = 'organizations'
ORDER BY policyname;

-- Policies sur vehicles
SELECT 
  '8️⃣ RLS VEHICLES' as diagnostic,
  policyname,
  cmd as operation,
  qual as using_condition
FROM pg_policies
WHERE tablename = 'vehicles'
ORDER BY policyname;

-- Policies sur drivers
SELECT 
  '8️⃣ RLS DRIVERS' as diagnostic,
  policyname,
  cmd as operation,
  qual as using_condition
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY policyname;

-- ============================================
-- 9️⃣ TEST COMPLET PAR TYPE
-- ============================================

-- Synthèse pour chaque type d'entreprise
SELECT 
  '9️⃣ SYNTHÈSE COMPLÈTE' as diagnostic,
  o.type,
  COUNT(DISTINCT o.id) as nb_organisations,
  COUNT(DISTINCT om.user_id) as nb_utilisateurs,
  COUNT(DISTINCT v.id) as nb_vehicules,
  COUNT(DISTINCT d.id) as nb_chauffeurs,
  MAX(o.created_at) as derniere_creation
FROM organizations o
LEFT JOIN organization_members om ON o.id = om.organization_id
LEFT JOIN vehicles v ON o.id = v.organization_id
LEFT JOIN drivers d ON o.id = d.organization_id
WHERE o.is_deleted = false
GROUP BY o.type
ORDER BY o.type;

-- ============================================
-- 🔟 PROBLÈMES POTENTIELS
-- ============================================

-- Organisations sans membres
SELECT 
  '🚨 ORGANISATIONS SANS MEMBRES' as alerte,
  o.id,
  o.name,
  o.type
FROM organizations o
WHERE o.is_deleted = false
AND NOT EXISTS (
  SELECT 1 FROM organization_members om 
  WHERE om.organization_id = o.id
);

-- Véhicules sans organisation
SELECT 
  '🚨 VÉHICULES ORPHELINS' as alerte,
  v.id,
  v.make,
  v.model,
  v.license_plate
FROM vehicles v
WHERE v.organization_id IS NULL
OR NOT EXISTS (
  SELECT 1 FROM organizations o 
  WHERE o.id = v.organization_id 
  AND o.is_deleted = false
);

-- Chauffeurs sans organisation
SELECT 
  '🚨 CHAUFFEURS ORPHELINS' as alerte,
  d.id,
  d.first_name,
  d.last_name
FROM drivers d
WHERE d.organization_id IS NULL
OR NOT EXISTS (
  SELECT 1 FROM organizations o 
  WHERE o.id = d.organization_id 
  AND o.is_deleted = false
);

-- ============================================
-- 1️⃣1️⃣ CRÉDIT VÉHICULES (NOUVELLE FONCTIONNALITÉ)
-- ============================================

SELECT 
  '1️⃣1️⃣ CRÉDITS VÉHICULES PAR TYPE' as diagnostic,
  o.type,
  COUNT(CASE WHEN v.has_credit = true THEN 1 END) as vehicules_avec_credit,
  COUNT(v.id) as total_vehicules,
  ROUND(
    COUNT(CASE WHEN v.has_credit = true THEN 1 END)::numeric / 
    NULLIF(COUNT(v.id), 0) * 100, 
    2
  ) as pourcentage_credit
FROM organizations o
LEFT JOIN vehicles v ON o.id = v.organization_id
WHERE o.is_deleted = false
GROUP BY o.type
ORDER BY pourcentage_credit DESC NULLS LAST;

-- Détail des crédits actifs
SELECT 
  '💳 CRÉDITS ACTIFS' as info,
  o.type as type_entreprise,
  o.name as entreprise,
  v.make || ' ' || v.model as vehicule,
  v.credit_type as type_credit,
  v.credit_amount as montant,
  v.credit_monthly_payment as mensualite,
  v.credit_end_date as fin_credit,
  v.credit_bank as banque
FROM organizations o
JOIN vehicles v ON o.id = v.organization_id
WHERE v.has_credit = true
AND o.is_deleted = false
ORDER BY o.type, v.credit_end_date;

-- ============================================
-- ✅ RÉSUMÉ FINAL
-- ============================================

SELECT 
  '✅ RÉSUMÉ FINAL' as resultat,
  '✅ Types d entreprise' as verification,
  (SELECT COUNT(DISTINCT type) FROM organizations WHERE is_deleted = false) as valeur,
  'Devrait être >= 1' as attendu;

SELECT 
  '✅ RÉSUMÉ FINAL' as resultat,
  '✅ Type mechanic existe' as verification,
  CASE 
    WHEN EXISTS (SELECT 1 FROM organizations WHERE type = 'mechanic' AND is_deleted = false)
    THEN '✅ OUI'
    ELSE '❌ NON'
  END as valeur,
  'Doit exister' as attendu;

SELECT 
  '✅ RÉSUMÉ FINAL' as resultat,
  '✅ Données accessibles par type' as verification,
  COUNT(*) as valeur,
  'Toutes les organisations' as attendu
FROM organizations o
WHERE o.is_deleted = false
AND (
  o.id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);
