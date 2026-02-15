-- =========================================
-- DIAGNOSTIC : Où sont les données Marchand & CO ?
-- Date : 11 Janvier 2026
-- =========================================

-- 🔍 Lister TOUTES les organisations
SELECT 
  '🏢 TOUTES LES ORGANISATIONS' as diagnostic,
  id,
  name,
  created_at
FROM organizations
ORDER BY created_at;

-- 🔍 Compter les organisations
SELECT 
  '📊 Nombre total d''organisations' as diagnostic,
  COUNT(*) as total
FROM organizations;

-- 🔍 Chercher spécifiquement "Marchand"
SELECT 
  '🔍 Recherche "Marchand"' as diagnostic,
  id,
  name,
  created_at
FROM organizations
WHERE name ILIKE '%marchand%'
   OR name ILIKE '%CO%';

-- 🔍 Lister TOUS les membres d'organisations
SELECT 
  '👥 TOUS LES MEMBRES' as diagnostic,
  om.organization_id,
  o.name as organization_name,
  om.user_id,
  up.name as user_name,
  up.email,
  om.role,
  om.created_at
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
LEFT JOIN user_profiles up ON up.id = om.user_id
ORDER BY o.name, up.name;

-- 🔍 Compter les membres par organisation
SELECT 
  '📊 Membres par organisation' as diagnostic,
  o.name as organization_name,
  COUNT(om.user_id) as member_count
FROM organizations o
LEFT JOIN organization_members om ON om.organization_id = o.id
GROUP BY o.id, o.name
ORDER BY o.name;

-- 🔍 Vérifier si RLS bloque les lectures
DO $$
DECLARE
  org_count INTEGER;
  member_count INTEGER;
BEGIN
  -- Désactiver temporairement RLS pour compter
  ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
  ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;
  
  SELECT COUNT(*) INTO org_count FROM organizations;
  SELECT COUNT(*) INTO member_count FROM organization_members;
  
  -- Réactiver RLS
  ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
  ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
  
  RAISE NOTICE '🔍 Sans RLS : % organisations, % membres', org_count, member_count;
END $$;

-- 🔍 Chercher dans les logs d'activité
SELECT 
  '📜 Logs récents liés à Marchand' as diagnostic,
  action,
  target,
  user_name,
  created_at
FROM activity_log
WHERE target ILIKE '%marchand%'
   OR action ILIKE '%marchand%'
ORDER BY created_at DESC
LIMIT 10;

-- Message final
SELECT '✅ Diagnostic terminé' as status,
       'Vérifiez les résultats ci-dessus' as instruction;
