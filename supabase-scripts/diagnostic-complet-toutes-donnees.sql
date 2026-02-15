-- =========================================
-- DIAGNOSTIC COMPLET - TOUTES LES DONNÉES
-- Date : 11 Janvier 2026
-- =========================================

-- Désactiver RLS sur toutes les tables pour voir TOUT
DO $$
DECLARE
  table_record RECORD;
BEGIN
  RAISE NOTICE '🔓 Désactivation RLS sur toutes les tables...';
  
  FOR table_record IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public'
  LOOP
    EXECUTE 'ALTER TABLE ' || table_record.tablename || ' DISABLE ROW LEVEL SECURITY';
  END LOOP;
  
  RAISE NOTICE '✅ RLS désactivé partout';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   1. LISTER TOUTES LES TABLES        ║
-- ╚═══════════════════════════════════════╝

SELECT 
  '📋 TOUTES LES TABLES DE LA BASE' as info,
  tablename as nom_table,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = tablename) as nombre_colonnes
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ╔═══════════════════════════════════════╗
-- ║   2. ORGANISATIONS                   ║
-- ╚═══════════════════════════════════════╝

SELECT '🏢 ORGANISATIONS' as categorie, * FROM organizations ORDER BY name;

SELECT 
  '📊 Total organisations' as info,
  COUNT(*) as total
FROM organizations;

-- ╔═══════════════════════════════════════╗
-- ║   3. VÉHICULES                       ║
-- ╚═══════════════════════════════════════╝

-- Chercher les tables qui pourraient contenir des véhicules
DO $$
DECLARE
  table_name TEXT;
BEGIN
  -- Vérifier vehicles
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicles') THEN
    RAISE NOTICE '✅ Table "vehicles" trouvée';
  END IF;
  
  -- Vérifier vehicules
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicules') THEN
    RAISE NOTICE '✅ Table "vehicules" trouvée';
  END IF;
  
  -- Vérifier cars
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'cars') THEN
    RAISE NOTICE '✅ Table "cars" trouvée';
  END IF;
  
  -- Vérifier voitures
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'voitures') THEN
    RAISE NOTICE '✅ Table "voitures" trouvée';
  END IF;
END $$;

-- Afficher le contenu si la table existe
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicles') THEN
    RAISE NOTICE '📦 Affichage de la table vehicles...';
  END IF;
END $$;

-- Lire vehicles SI la table existe
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicles') THEN
    RAISE NOTICE '📦 Affichage du contenu de vehicles...';
    EXECUTE 'SELECT * FROM vehicles ORDER BY created_at DESC';
  ELSE
    RAISE NOTICE '⚠️ Table "vehicles" n''existe pas';
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicules') THEN
    RAISE NOTICE '📦 Affichage du contenu de vehicules...';
    EXECUTE 'SELECT * FROM vehicules ORDER BY created_at DESC';
  ELSE
    RAISE NOTICE '⚠️ Table "vehicules" n''existe pas';
  END IF;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   4. CHAUFFEURS                      ║
-- ╚═══════════════════════════════════════╝

-- Chercher les tables qui pourraient contenir des chauffeurs
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'drivers') THEN
    RAISE NOTICE '✅ Table "drivers" trouvée';
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'chauffeurs') THEN
    RAISE NOTICE '✅ Table "chauffeurs" trouvée';
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'conducteurs') THEN
    RAISE NOTICE '✅ Table "conducteurs" trouvée';
  END IF;
END $$;

-- Lire drivers SI la table existe
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'drivers') THEN
    RAISE NOTICE '📦 Affichage du contenu de drivers...';
    EXECUTE 'SELECT * FROM drivers ORDER BY created_at DESC';
  ELSE
    RAISE NOTICE '⚠️ Table "drivers" n''existe pas';
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'chauffeurs') THEN
    RAISE NOTICE '📦 Affichage du contenu de chauffeurs...';
    EXECUTE 'SELECT * FROM chauffeurs ORDER BY created_at DESC';
  ELSE
    RAISE NOTICE '⚠️ Table "chauffeurs" n''existe pas';
  END IF;
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   5. UTILISATEURS                    ║
-- ╚═══════════════════════════════════════╝

SELECT 
  '👥 UTILISATEURS' as categorie,
  id,
  name,
  email,
  role,
  created_at
FROM user_profiles
ORDER BY name;

-- ╔═══════════════════════════════════════╗
-- ║   6. MEMBRES ORGANISATIONS           ║
-- ╚═══════════════════════════════════════╝

SELECT 
  '🔗 MEMBRES ORGANISATIONS' as categorie,
  o.name as organisation,
  up.name as utilisateur,
  up.email,
  om.role,
  om.created_at
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
LEFT JOIN user_profiles up ON up.id = om.user_id
ORDER BY o.name, up.name;

-- ╔═══════════════════════════════════════╗
-- ║   7. LOGS D'ACTIVITÉ                 ║
-- ╚═══════════════════════════════════════╝

SELECT 
  '📜 DERNIÈRES ACTIVITÉS' as categorie,
  action,
  target,
  user_name,
  type,
  created_at
FROM activity_log
ORDER BY created_at DESC
LIMIT 20;

-- ╔═══════════════════════════════════════╗
-- ║   8. RÉACTIVER RLS                   ║
-- ╚═══════════════════════════════════════╝

DO $$
DECLARE
  table_record RECORD;
BEGIN
  RAISE NOTICE '🔒 Réactivation RLS sur toutes les tables...';
  
  FOR table_record IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public'
  LOOP
    EXECUTE 'ALTER TABLE ' || table_record.tablename || ' ENABLE ROW LEVEL SECURITY';
  END LOOP;
  
  RAISE NOTICE '✅ RLS réactivé partout';
END $$;

-- ╔═══════════════════════════════════════╗
-- ║   RÉSUMÉ FINAL                       ║
-- ╚═══════════════════════════════════════╝

DO $$
DECLARE
  org_count INTEGER;
  user_count INTEGER;
  vehicle_count INTEGER := 0;
  driver_count INTEGER := 0;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  SELECT COUNT(*) INTO user_count FROM user_profiles;
  
  -- Compter véhicules si table existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicles') THEN
    EXECUTE 'SELECT COUNT(*) FROM vehicles' INTO vehicle_count;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'vehicules') THEN
    EXECUTE 'SELECT COUNT(*) FROM vehicules' INTO vehicle_count;
  END IF;
  
  -- Compter chauffeurs si table existe
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'drivers') THEN
    EXECUTE 'SELECT COUNT(*) FROM drivers' INTO driver_count;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'chauffeurs') THEN
    EXECUTE 'SELECT COUNT(*) FROM chauffeurs' INTO driver_count;
  END IF;
  
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📊 RÉSUMÉ DES DONNÉES';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '🏢 Organisations : %', org_count;
  RAISE NOTICE '👥 Utilisateurs : %', user_count;
  RAISE NOTICE '🚗 Véhicules : %', vehicle_count;
  RAISE NOTICE '👤 Chauffeurs : %', driver_count;
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

SELECT 
  '✅ DIAGNOSTIC COMPLET TERMINÉ' as status,
  'Vérifiez les résultats ci-dessus pour voir toutes vos données' as instruction;
