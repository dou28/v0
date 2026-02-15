-- ============================================================================
-- CORRECTION : Aucune organisation trouvée
-- ============================================================================
-- Ce script diagnostique et crée une organisation pour vous
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 DIAGNOSTIC COMPLET';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 1. Vérifier les utilisateurs
DO $$
DECLARE
  user_count INTEGER;
  user_rec RECORD;
BEGIN
  SELECT COUNT(*) INTO user_count FROM auth.users;
  
  RAISE NOTICE '1️⃣  UTILISATEURS :';
  RAISE NOTICE '   Total: %', user_count;
  RAISE NOTICE '';
  
  IF user_count = 0 THEN
    RAISE NOTICE '   ❌ AUCUN utilisateur trouvé !';
    RAISE NOTICE '   ➡️  Créez un compte via l''interface de connexion';
    RAISE NOTICE '';
    RETURN;
  END IF;
  
  FOR user_rec IN
    SELECT id, email, created_at
    FROM auth.users
    ORDER BY created_at
  LOOP
    RAISE NOTICE '   👤 Email: %', user_rec.email;
    RAISE NOTICE '      ID: %', user_rec.id;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 2. Vérifier les organisations
DO $$
DECLARE
  org_count INTEGER;
  org_active_count INTEGER;
  org_rec RECORD;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  SELECT COUNT(*) INTO org_active_count FROM organizations WHERE is_deleted = false;
  
  RAISE NOTICE '2️⃣  ORGANISATIONS :';
  RAISE NOTICE '   Total: %', org_count;
  RAISE NOTICE '   Actives: %', org_active_count;
  RAISE NOTICE '';
  
  IF org_count = 0 THEN
    RAISE NOTICE '   ❌ AUCUNE organisation dans la base de données';
    RAISE NOTICE '';
  ELSE
    FOR org_rec IN
      SELECT id, name, type, created_by, is_deleted, created_at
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
  END IF;
END $$;

-- 3. Vérifier les membres
DO $$
DECLARE
  member_count INTEGER;
  member_rec RECORD;
BEGIN
  SELECT COUNT(*) INTO member_count FROM organization_members;
  
  RAISE NOTICE '3️⃣  MEMBRES D''ORGANISATIONS :';
  RAISE NOTICE '   Total: %', member_count;
  RAISE NOTICE '';
  
  IF member_count = 0 THEN
    RAISE NOTICE '   ❌ AUCUN membre trouvé';
    RAISE NOTICE '';
  ELSE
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
      RAISE NOTICE '      Rôle: %', member_rec.role;
      RAISE NOTICE '      Org supprimée: %', member_rec.is_deleted;
      RAISE NOTICE '';
    END LOOP;
  END IF;
END $$;

-- 4. SOLUTION : Créer une organisation de test
DO $$
DECLARE
  first_user_id UUID;
  first_user_email TEXT;
  new_org_id UUID;
  org_exists BOOLEAN := false;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 SOLUTION : CRÉATION D''UNE ORGANISATION';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Prendre le premier utilisateur
  SELECT id, email INTO first_user_id, first_user_email
  FROM auth.users
  ORDER BY created_at
  LIMIT 1;
  
  IF first_user_id IS NULL THEN
    RAISE NOTICE '❌ Aucun utilisateur trouvé. Créez un compte d''abord.';
    RETURN;
  END IF;
  
  RAISE NOTICE '👤 Utilisateur: %', first_user_email;
  RAISE NOTICE '   ID: %', first_user_id;
  RAISE NOTICE '';
  
  -- Vérifier si l'utilisateur a déjà une organisation
  SELECT EXISTS(
    SELECT 1 
    FROM organization_members om
    JOIN organizations o ON om.organization_id = o.id
    WHERE om.user_id = first_user_id
    AND o.is_deleted = false
  ) INTO org_exists;
  
  IF org_exists THEN
    RAISE NOTICE '✅ Vous avez déjà une organisation active';
    RAISE NOTICE '   ➡️  Le problème est ailleurs (cache, RLS, etc.)';
    RAISE NOTICE '';
  ELSE
    RAISE NOTICE '🔨 Création d''une nouvelle organisation...';
    RAISE NOTICE '';
    
    -- Créer une organisation
    INSERT INTO organizations (name, type, created_by)
    VALUES ('Mon Entreprise', 'mechanic', first_user_id)
    RETURNING id INTO new_org_id;
    
    RAISE NOTICE '✅ Organisation créée avec succès !';
    RAISE NOTICE '   🏢 Nom: Mon Entreprise';
    RAISE NOTICE '   🔧 Type: Mécanique et Carrosserie';
    RAISE NOTICE '   🆔 ID: %', new_org_id;
    RAISE NOTICE '';
    
    -- Le trigger devrait créer automatiquement le membre
    -- Mais on va le vérifier et le créer manuellement si nécessaire
    PERFORM pg_sleep(0.5); -- Attendre que le trigger s'exécute
    
    -- Vérifier si le membre a été créé
    IF NOT EXISTS(
      SELECT 1 FROM organization_members 
      WHERE organization_id = new_org_id AND user_id = first_user_id
    ) THEN
      RAISE NOTICE '⚠️  Le trigger n''a pas créé le membre automatiquement';
      RAISE NOTICE '   ➡️  Création manuelle...';
      
      INSERT INTO organization_members (organization_id, user_id, role)
      VALUES (new_org_id, first_user_id, 'admin');
      
      RAISE NOTICE '   ✅ Membre créé manuellement avec le rôle ADMIN';
    ELSE
      -- Forcer le rôle à admin
      UPDATE organization_members
      SET role = 'admin'
      WHERE organization_id = new_org_id AND user_id = first_user_id;
      
      RAISE NOTICE '   ✅ Membre déjà créé par le trigger';
      RAISE NOTICE '   👑 Rôle forcé à ADMIN';
    END IF;
    
    RAISE NOTICE '';
  END IF;
END $$;

-- 5. Vérification finale
DO $$
DECLARE
  user_rec RECORD;
  org_rec RECORD;
  org_count INTEGER := 0;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ VÉRIFICATION FINALE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  FOR user_rec IN
    SELECT id, email FROM auth.users ORDER BY created_at LIMIT 1
  LOOP
    RAISE NOTICE '👤 Utilisateur: %', user_rec.email;
    RAISE NOTICE '';
    RAISE NOTICE '   📋 Organisations visibles :';
    RAISE NOTICE '';
    
    FOR org_rec IN
      SELECT 
        o.id,
        o.name,
        o.type,
        om.role,
        o.is_deleted
      FROM organizations o
      JOIN organization_members om ON o.id = om.organization_id
      WHERE om.user_id = user_rec.id
      AND o.is_deleted = false
      ORDER BY o.created_at
    LOOP
      org_count := org_count + 1;
      
      RAISE NOTICE '      %️⃣  % (%)', org_count, org_rec.name, org_rec.type;
      RAISE NOTICE '         Rôle: % %',
        org_rec.role,
        CASE WHEN org_rec.role = 'admin' THEN '👑' ELSE '' END;
      RAISE NOTICE '';
    END LOOP;
    
    IF org_count = 0 THEN
      RAISE NOTICE '      ❌ AUCUNE organisation visible !';
      RAISE NOTICE '';
      RAISE NOTICE '      🔍 Causes possibles :';
      RAISE NOTICE '         1. Politiques RLS (Row Level Security) trop restrictives';
      RAISE NOTICE '         2. Le trigger n''a pas fonctionné';
      RAISE NOTICE '         3. Problème de permissions dans Supabase';
      RAISE NOTICE '';
      RAISE NOTICE '      🔧 Solution :';
      RAISE NOTICE '         Allez dans Supabase → Table Editor → organizations';
      RAISE NOTICE '         Vérifiez que votre organisation existe';
      RAISE NOTICE '';
    ELSE
      RAISE NOTICE '';
      RAISE NOTICE '   ✅ SUCCÈS ! % organisation(s) trouvée(s)', org_count;
      RAISE NOTICE '';
      RAISE NOTICE '   🎯 PROCHAINES ÉTAPES :';
      RAISE NOTICE '      1. Videz le cache : Ctrl+Shift+R';
      RAISE NOTICE '      2. Déconnectez-vous';
      RAISE NOTICE '      3. Reconnectez-vous';
      RAISE NOTICE '      4. Le tableau devrait se remplir !';
    END IF;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 6. Afficher les politiques RLS
DO $$
DECLARE
  policy_rec RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔒 POLITIQUES RLS (Row Level Security) :';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      schemaname,
      tablename,
      policyname,
      permissive,
      roles,
      cmd,
      qual
    FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename IN ('organizations', 'organization_members')
    ORDER BY tablename, policyname
  LOOP
    RAISE NOTICE '   📋 Table: %.%', policy_rec.schemaname, policy_rec.tablename;
    RAISE NOTICE '      Nom: %', policy_rec.policyname;
    RAISE NOTICE '      Commande: %', policy_rec.cmd;
    RAISE NOTICE '      Condition: %', COALESCE(policy_rec.qual::TEXT, 'true');
    RAISE NOTICE '';
  END LOOP;
END $$;
