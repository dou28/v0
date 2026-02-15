-- 🔍 DIAGNOSTIC RAPIDE : SÉPARATION DES ORGANISATIONS
-- Ce script vérifie si vos données sont correctement séparées

-- ============================================
-- 1️⃣ VOS ORGANISATIONS
-- ============================================
SELECT
  '1️⃣ VOS ORGANISATIONS' as section,
  id,
  name,
  type,
  status
FROM organizations
WHERE status = 'active' OR status IS NULL
ORDER BY name;

-- ============================================
-- 2️⃣ VÉHICULES PAR ORGANISATION
-- ============================================
SELECT
  '2️⃣ VÉHICULES' as section,
  o.name as organisation,
  v.immatriculation,
  v.marque,
  v.modele,
  v.organization_id
FROM vehicles v
LEFT JOIN organizations o ON v.organization_id = o.id
ORDER BY o.name, v.immatriculation;

-- ============================================
-- 3️⃣ CHAUFFEURS PAR ORGANISATION
-- ============================================
SELECT
  '3️⃣ CHAUFFEURS' as section,
  o.name as organisation,
  d.nom,
  d.prenom,
  d.organization_id
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
ORDER BY o.name, d.nom;

-- ============================================
-- 4️⃣ CLIENTS PAR ORGANISATION
-- ============================================
SELECT
  '4️⃣ CLIENTS' as section,
  o.name as organisation,
  c.nom,
  c.prenom,
  c.organization_id
FROM clients c
LEFT JOIN organizations o ON c.organization_id = o.id
ORDER BY o.name, c.nom;

-- ============================================
-- 5️⃣ COMPTAGE GLOBAL
-- ============================================
SELECT
  '5️⃣ COMPTAGE' as section,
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
-- 6️⃣ DONNÉES ORPHELINES (sans organization_id)
-- ============================================
SELECT
  '6️⃣ ORPHELINS' as section,
  'vehicles' as table_name,
  immatriculation as identifier,
  organization_id
FROM vehicles
WHERE organization_id IS NULL

UNION ALL

SELECT
  '6️⃣ ORPHELINS' as section,
  'drivers' as table_name,
  nom || ' ' || prenom as identifier,
  organization_id
FROM drivers
WHERE organization_id IS NULL

UNION ALL

SELECT
  '6️⃣ ORPHELINS' as section,
  'clients' as table_name,
  nom || ' ' || prenom as identifier,
  organization_id
FROM clients
WHERE organization_id IS NULL;

-- ============================================
-- 7️⃣ RLS POLICIES
-- ============================================
SELECT
  '7️⃣ RLS POLICIES' as section,
  tablename as table_name,
  policyname as policy_name,
  cmd as operation,
  CASE 
    WHEN qual IS NOT NULL THEN 'WITH CHECK'
    ELSE 'BASIC'
  END as type
FROM pg_policies
WHERE tablename IN ('vehicles', 'drivers', 'clients', 'organizations', 'organization_members')
ORDER BY tablename, policyname;

-- ============================================
-- ✅ INTERPRÉTATION
-- ============================================
-- 
-- ✅ BON ÉTAT :
-- - Tous les véhicules/chauffeurs/clients ont un organization_id
-- - Chaque organisation a ses propres données
-- - Aucune donnée orpheline
-- - Chaque table a 4 RLS policies (SELECT, INSERT, UPDATE, DELETE)
--
-- ⚠️ PROBLÈMES :
-- - organization_id = NULL → Donnée orpheline !
-- - Mêmes données dans plusieurs organisations → Mélange !
-- - Moins de 4 policies par table → RLS incomplet !
--
-- 🔧 SOLUTION :
-- Si vous voyez des problèmes, exécutez :
-- supabase-scripts/FIX-SEPARATION-COMPLETE.sql
