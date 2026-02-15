-- ============================================================================
-- DIAGNOSTIC URGENT : VÉRIFIER L'ÉTAT RÉEL DES CHAUFFEURS
-- ============================================================================
-- Ce script vérifie si les chauffeurs existent vraiment dans la base
-- ============================================================================

-- 1. COMPTER TOUS LES CHAUFFEURS (sans filtre RLS - avec service_role)
SELECT 
  'TOTAL CHAUFFEURS (brut)' as type,
  COUNT(*) as nombre
FROM drivers;

-- 2. LISTER TOUS LES CHAUFFEURS (sans filtre)
SELECT 
  'LISTE COMPLÈTE' as type,
  id,
  nom,
  prenom,
  email,
  tel,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC;

-- 3. VÉRIFIER LES ORGANISATIONS EXISTANTES
SELECT 
  'ORGANISATIONS' as type,
  id,
  name,
  created_at
FROM organizations
ORDER BY created_at DESC;

-- 4. VÉRIFIER LA CORRESPONDANCE CHAUFFEURS / ORGANISATIONS
SELECT 
  'CORRESPONDANCE' as type,
  d.id as driver_id,
  d.nom || ' ' || d.prenom as nom_chauffeur,
  d.organization_id,
  o.name as nom_organisation,
  CASE 
    WHEN d.organization_id IS NULL THEN '❌ NULL'
    WHEN o.id IS NULL THEN '❌ ORPHELIN'
    ELSE '✅ OK'
  END as statut
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
ORDER BY d.created_at DESC;

-- 5. COMPTER PAR STATUT
SELECT 
  'STATISTIQUES' as type,
  COUNT(*) as total,
  COUNT(CASE WHEN organization_id IS NULL THEN 1 END) as sans_org,
  COUNT(CASE WHEN o.id IS NULL AND d.organization_id IS NOT NULL THEN 1 END) as orphelins,
  COUNT(CASE WHEN o.id IS NOT NULL THEN 1 END) as valides
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id;

-- 6. VÉRIFIER LES POLITIQUES RLS ACTUELLES
SELECT 
  'POLITIQUES RLS' as type,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY policyname;

-- 7. TEST DE LECTURE SIMULÉE (comme l'application)
-- Remplacez 'VOTRE_ORG_ID' par votre organization_id réel
SELECT 
  'TEST APP (avec filtre org)' as type,
  COUNT(*) as chauffeurs_visibles
FROM drivers
WHERE organization_id = (
  SELECT id FROM organizations ORDER BY created_at ASC LIMIT 1
);

-- 8. VÉRIFIER LES DERNIÈRES MODIFICATIONS
SELECT 
  'DERNIÈRES MODIFICATIONS' as type,
  id,
  nom,
  prenom,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC
LIMIT 10;
