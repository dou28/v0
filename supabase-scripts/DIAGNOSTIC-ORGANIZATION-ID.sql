-- ============================================
-- DIAGNOSTIC : Vérifier les colonnes organization_id
-- ============================================
-- Ce script vérifie quelles tables ont la colonne organization_id

-- Vérifier toutes les tables qui ont organization_id
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND column_name = 'organization_id'
ORDER BY table_name;

-- Vérifier si les tables référencées existent
SELECT 
    table_schema,
    table_name,
    CASE 
        WHEN table_name IN ('organizations', 'drivers', 'vehicles', 'clients', 'planning_recurrences', 'planning_courses', 'vehicle_usage_logs')
        THEN '✅ Table existe'
        ELSE '❌ Table manquante'
    END as status
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('organizations', 'drivers', 'vehicles', 'clients', 'planning_recurrences', 'planning_courses', 'vehicle_usage_logs')
ORDER BY table_name;

-- Vérifier la structure de la table organizations
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'organizations'
ORDER BY ordinal_position;
