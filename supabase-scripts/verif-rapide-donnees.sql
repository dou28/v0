-- =========================================
-- VÉRIFICATION RAPIDE - État des données
-- Date : 11 Janvier 2026
-- =========================================

-- 1. Organisations
SELECT 
  '🏢 ORGANISATIONS' as type,
  id,
  name,
  created_at
FROM organizations
ORDER BY name;

-- 2. Véhicules avec leur organisation
SELECT 
  '🚗 VÉHICULES' as type,
  v.id,
  v.immatriculation,
  v.marque,
  v.modele,
  o.name as organisation,
  v.organization_id
FROM vehicles v
LEFT JOIN organizations o ON o.id = v.organization_id
ORDER BY o.name, v.immatriculation;

-- 3. Chauffeurs avec leur organisation
SELECT 
  '👤 CHAUFFEURS' as type,
  d.id,
  d.nom,
  d.prenom,
  o.name as organisation,
  d.organization_id
FROM drivers d
LEFT JOIN organizations o ON o.id = d.organization_id
ORDER BY o.name, d.nom;

-- 4. Résumé par organisation
SELECT 
  '📊 RÉSUMÉ' as type,
  o.name as organisation,
  (SELECT COUNT(*) FROM vehicles WHERE organization_id = o.id) as véhicules,
  (SELECT COUNT(*) FROM drivers WHERE organization_id = o.id) as chauffeurs,
  (SELECT COUNT(*) FROM clients WHERE organization_id = o.id) as clients
FROM organizations o
ORDER BY o.name;

-- 5. Membres de Marchand & CO
SELECT 
  '👥 MEMBRES MARCHAND & CO' as type,
  up.name as utilisateur,
  up.email,
  om.role as rôle
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
JOIN user_profiles up ON up.id = om.user_id
WHERE o.name ILIKE '%marchand%'
ORDER BY up.name;

-- 6. Vérifier les véhicules orphelins
SELECT 
  '⚠️ VÉHICULES SANS ORGANISATION' as type,
  COUNT(*) as total
FROM vehicles
WHERE organization_id IS NULL;

SELECT 
  '⚠️ CHAUFFEURS SANS ORGANISATION' as type,
  COUNT(*) as total
FROM drivers
WHERE organization_id IS NULL;
