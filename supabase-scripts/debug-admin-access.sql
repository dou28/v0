-- ============================================================================
-- DEBUG : ACCÈS ADMINISTRATEUR
-- ============================================================================
-- Ce script affiche EXACTEMENT ce que l'application va voir
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 DEBUG COMPLET DE L''ACCÈS ADMINISTRATEUR';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 1. Vérifier les utilisateurs
DO $$
DECLARE
  user_rec RECORD;
BEGIN
  RAISE NOTICE '1️⃣  UTILISATEURS DANS auth.users :';
  RAISE NOTICE '';
  
  FOR user_rec IN
    SELECT id, email, created_at
    FROM auth.users
    ORDER BY created_at
  LOOP
    RAISE NOTICE '   👤 Email: %', user_rec.email;
    RAISE NOTICE '      ID: %', user_rec.id;
    RAISE NOTICE '      Créé: %', user_rec.created_at;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 2. Vérifier les profils
DO $$
DECLARE
  profile_rec RECORD;
BEGIN
  RAISE NOTICE '2️⃣  PROFILS UTILISATEURS :';
  RAISE NOTICE '';
  
  FOR profile_rec IN
    SELECT up.id, up.name, au.email
    FROM user_profiles up
    JOIN auth.users au ON up.id = au.id
    ORDER BY up.created_at
  LOOP
    RAISE NOTICE '   👤 Nom: %', profile_rec.name;
    RAISE NOTICE '      Email: %', profile_rec.email;
    RAISE NOTICE '      ID: %', profile_rec.id;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 3. Vérifier les organisations
DO $$
DECLARE
  org_rec RECORD;
BEGIN
  RAISE NOTICE '3️⃣  ORGANISATIONS :';
  RAISE NOTICE '';
  
  FOR org_rec IN
    SELECT id, name, type, created_by, is_deleted
    FROM organizations
    ORDER BY created_at
  LOOP
    RAISE NOTICE '   🏢 Nom: %', org_rec.name;
    RAISE NOTICE '      Type: %', org_rec.type;
    RAISE NOTICE '      ID: %', org_rec.id;
    RAISE NOTICE '      Créée par: %', org_rec.created_by;
    RAISE NOTICE '      Supprimée: %', org_rec.is_deleted;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 4. Vérifier les membres d'organisations
DO $$
DECLARE
  member_rec RECORD;
BEGIN
  RAISE NOTICE '4️⃣  MEMBRES DES ORGANISATIONS :';
  RAISE NOTICE '';
  
  FOR member_rec IN
    SELECT 
      om.id,
      om.user_id,
      om.organization_id,
      om.role,
      o.name as org_name,
      au.email,
      o.is_deleted
    FROM organization_members om
    JOIN organizations o ON om.organization_id = o.id
    JOIN auth.users au ON om.user_id = au.id
    ORDER BY om.created_at
  LOOP
    RAISE NOTICE '   👥 Email: %', member_rec.email;
    RAISE NOTICE '      Organisation: %', member_rec.org_name;
    RAISE NOTICE '      Rôle: % %', 
      member_rec.role,
      CASE 
        WHEN member_rec.role = 'admin' THEN '👑'
        WHEN member_rec.role = 'creator' THEN '🔨'
        ELSE '👤'
      END;
    RAISE NOTICE '      Org supprimée: %', member_rec.is_deleted;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 5. SIMULATION DE LA REQUÊTE DE L'APPLICATION
DO $$
DECLARE
  result_rec RECORD;
  user_id_to_test UUID;
  has_admin BOOLEAN := false;
BEGIN
  RAISE NOTICE '5️⃣  SIMULATION DE CE QUE L''APPLICATION VOIT :';
  RAISE NOTICE '';
  
  -- Prendre le premier utilisateur
  SELECT id INTO user_id_to_test FROM auth.users LIMIT 1;
  
  RAISE NOTICE '🔍 Test pour l''utilisateur ID: %', user_id_to_test;
  RAISE NOTICE '';
  
  RAISE NOTICE '📋 REQUÊTE SQL UTILISÉE PAR L''APPLICATION :';
  RAISE NOTICE 'SELECT o.*, om.role';
  RAISE NOTICE 'FROM organizations o';
  RAISE NOTICE 'JOIN organization_members om ON o.id = om.organization_id';
  RAISE NOTICE 'WHERE om.user_id = ''%''', user_id_to_test;
  RAISE NOTICE 'AND o.is_deleted = false';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSULTATS :';
  RAISE NOTICE '';
  
  FOR result_rec IN
    SELECT 
      o.id,
      o.name,
      o.type,
      om.role,
      o.is_deleted
    FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = user_id_to_test
    AND o.is_deleted = false
    ORDER BY o.name
  LOOP
    RAISE NOTICE '   🏢 Organisation: %', result_rec.name;
    RAISE NOTICE '      Type: %', result_rec.type;
    RAISE NOTICE '      Rôle: % %', 
      result_rec.role,
      CASE 
        WHEN result_rec.role = 'admin' THEN '👑 ADMIN ✅'
        WHEN result_rec.role = 'creator' THEN '🔨 CRÉATEUR'
        ELSE '👤 MEMBRE'
      END;
    RAISE NOTICE '';
    
    IF result_rec.role = 'admin' THEN
      has_admin := true;
    END IF;
  END LOOP;
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
  IF has_admin THEN
    RAISE NOTICE '✅ VERDICT : Le bouton "Panneau d''administration" DEVRAIT s''afficher';
    RAISE NOTICE '';
    RAISE NOTICE '💡 Si vous ne voyez pas le bouton :';
    RAISE NOTICE '   1. Déconnectez-vous complètement';
    RAISE NOTICE '   2. Fermez l''onglet du navigateur';
    RAISE NOTICE '   3. Ouvrez un nouvel onglet';
    RAISE NOTICE '   4. Reconnectez-vous';
    RAISE NOTICE '   5. Videz le cache (Ctrl+Shift+R ou Cmd+Shift+R)';
  ELSE
    RAISE NOTICE '❌ VERDICT : Aucun rôle admin trouvé';
    RAISE NOTICE '';
    RAISE NOTICE '🔧 SOLUTION : Exécutez /make-me-admin.sql';
  END IF;
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 6. Compter les admins
DO $$
DECLARE
  admin_count INTEGER;
  creator_count INTEGER;
  member_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO admin_count 
  FROM organization_members om
  JOIN organizations o ON om.organization_id = o.id
  WHERE om.role = 'admin' AND o.is_deleted = false;
  
  SELECT COUNT(*) INTO creator_count 
  FROM organization_members om
  JOIN organizations o ON om.organization_id = o.id
  WHERE om.role = 'creator' AND o.is_deleted = false;
  
  SELECT COUNT(*) INTO member_count 
  FROM organization_members om
  JOIN organizations o ON om.organization_id = o.id
  WHERE om.role = 'member' AND o.is_deleted = false;
  
  RAISE NOTICE '6️⃣  STATISTIQUES DES RÔLES (organisations actives) :';
  RAISE NOTICE '';
  RAISE NOTICE '   👑 Admins: %', admin_count;
  RAISE NOTICE '   🔨 Créateurs: %', creator_count;
  RAISE NOTICE '   👤 Membres: %', member_count;
  RAISE NOTICE '';
END $$;
