-- =========================================
-- DIAGNOSTIC ULTRA SIMPLE
-- Ne peut PAS échouer
-- Date : 11 Janvier 2026
-- =========================================

-- Désactiver RLS partout
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE 'ALTER TABLE ' || quote_ident(r.tablename) || ' DISABLE ROW LEVEL SECURITY';
  END LOOP;
END $$;

-- 1. LISTER TOUTES LES TABLES
SELECT 
  tablename as "📋 TABLE",
  pg_size_pretty(pg_total_relation_size(quote_ident(tablename))) as "💾 TAILLE"
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. COMPTER LES LIGNES PAR TABLE
DO $$
DECLARE
  r RECORD;
  row_count INTEGER;
BEGIN
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📊 NOMBRE DE LIGNES PAR TABLE';
  RAISE NOTICE '═══════════════════════════════════════';
  
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
  LOOP
    EXECUTE 'SELECT COUNT(*) FROM ' || quote_ident(r.tablename) INTO row_count;
    RAISE NOTICE '  % : % lignes', rpad(r.tablename, 30), row_count;
  END LOOP;
  
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

-- 3. ORGANISATIONS
SELECT 
  '🏢' as icone,
  id,
  name as nom,
  created_at as "créé le"
FROM organizations
ORDER BY name;

-- 4. UTILISATEURS
SELECT 
  '👤' as icone,
  name as nom,
  email,
  role as rôle,
  created_at as "créé le"
FROM user_profiles
ORDER BY name;

-- 5. MEMBRES ORGANISATIONS
SELECT 
  '🔗' as icone,
  o.name as organisation,
  u.name as utilisateur,
  om.role as rôle
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
JOIN user_profiles u ON u.id = om.user_id
ORDER BY o.name, u.name;

-- Réactiver RLS
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE 'ALTER TABLE ' || quote_ident(r.tablename) || ' ENABLE ROW LEVEL SECURITY';
  END LOOP;
END $$;

-- RÉSUMÉ FINAL
DO $$
DECLARE
  org_count INTEGER;
  user_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  SELECT COUNT(*) INTO user_count FROM user_profiles;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ DIAGNOSTIC TERMINÉ';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '🏢 Organisations : %', org_count;
  RAISE NOTICE '👥 Utilisateurs : %', user_count;
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE 'Vérifiez la liste des tables ci-dessus pour';
  RAISE NOTICE 'voir si "vehicles" ou "drivers" existent.';
  RAISE NOTICE '';
END $$;
