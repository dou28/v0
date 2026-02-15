-- ============================================
-- VÉRIFIER LES TRIGGERS ET FONCTIONS QUI MODIFIENT LE TYPE
-- ============================================

-- 1. Vérifier tous les triggers sur organizations
SELECT 
  tgname AS trigger_name,
  CASE 
    WHEN tgtype::int & 2 = 2 THEN 'BEFORE'
    ELSE 'AFTER'
  END AS trigger_timing,
  CASE 
    WHEN tgtype::int & 4 = 4 THEN 'INSERT'
    WHEN tgtype::int & 8 = 8 THEN 'DELETE'
    WHEN tgtype::int & 16 = 16 THEN 'UPDATE'
    ELSE 'UNKNOWN'
  END AS trigger_event,
  pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'organizations'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 2. Vérifier les fonctions qui pourraient modifier le type
SELECT 
  p.proname AS function_name,
  n.nspname AS schema_name,
  pg_get_functiondef(p.oid) AS function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname IN ('public', 'auth')
  AND (
    pg_get_functiondef(p.oid) LIKE '%organizations%'
    AND (
      pg_get_functiondef(p.oid) LIKE '%type%'
      OR pg_get_functiondef(p.oid) LIKE '%INSERT%'
      OR pg_get_functiondef(p.oid) LIKE '%UPDATE%'
    )
  )
ORDER BY p.proname;

-- 3. Vérifier les règles (rules) sur organizations
SELECT 
  rulename AS rule_name,
  pg_get_ruledef(oid) AS rule_definition
FROM pg_rewrite
WHERE ev_class = 'organizations'::regclass;

-- 4. Vérifier les vues qui pourraient affecter organizations
SELECT 
  table_name,
  view_definition
FROM information_schema.views
WHERE table_schema = 'public'
  AND view_definition LIKE '%organizations%'
  AND view_definition LIKE '%type%';
