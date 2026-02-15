-- 🔍 VÉRIFICATION DES TRIGGERS SUR ORGANIZATIONS
-- Pour voir s'il y a un trigger automatique qui crée organization_members

-- 1️⃣ Lister tous les triggers sur la table organizations
SELECT 
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers
WHERE event_object_table = 'organizations'
ORDER BY trigger_name;

-- 2️⃣ Vérifier les fonctions liées aux triggers
SELECT 
    p.proname as function_name,
    pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname LIKE '%organization%'
ORDER BY p.proname;
