-- =========================================
-- DIAGNOSTIC SIMPLE - Trouver vos données
-- Date : 11 Janvier 2026
-- =========================================

-- Désactiver temporairement RLS pour TOUT voir
ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- 🔍 LISTER TOUTES LES ORGANISATIONS
SELECT 
  '🏢 TOUTES LES ORGANISATIONS (sans RLS)' as info,
  id,
  name,
  created_at
FROM organizations
ORDER BY name;

-- 🔍 COMPTER
SELECT 
  '📊 TOTAL' as info,
  COUNT(*) as nombre_organisations
FROM organizations;

-- 🔍 CHERCHER MARCHAND
SELECT 
  '🔍 RECHERCHE "MARCHAND"' as info,
  id,
  name,
  created_at
FROM organizations
WHERE name ILIKE '%marchand%'
   OR name ILIKE '%CO%';

-- 🔍 MEMBRES PAR ORGANISATION
SELECT 
  '👥 MEMBRES' as info,
  o.name as organisation,
  COUNT(om.user_id) as nombre_membres
FROM organizations o
LEFT JOIN organization_members om ON om.organization_id = o.id
GROUP BY o.id, o.name
ORDER BY o.name;

-- Réactiver RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  RAISE NOTICE '✅ Diagnostic terminé, RLS réactivé';
END $$;
