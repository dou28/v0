-- ============================================================================
-- CRÉATION FORCÉE D'UNE ORGANISATION DE TEST
-- ============================================================================
-- Ce script crée une organisation et vous ajoute comme admin
-- Il contourne les problèmes de triggers et de RLS
-- ============================================================================

DO $$ 
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_org_id UUID;
  v_member_exists BOOLEAN;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔨 CRÉATION FORCÉE D''UNE ORGANISATION';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- 1. Récupérer le premier utilisateur
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  ORDER BY created_at
  LIMIT 1;
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '❌ Aucun utilisateur trouvé. Créez un compte d''abord !';
  END IF;
  
  RAISE NOTICE '✅ Utilisateur trouvé :';
  RAISE NOTICE '   📧 Email: %', v_user_email;
  RAISE NOTICE '   🆔 ID: %', v_user_id;
  RAISE NOTICE '';
  
  -- 2. Supprimer les anciennes organisations de test
  RAISE NOTICE '🧹 Nettoyage des anciennes organisations de test...';
  
  DELETE FROM organization_members
  WHERE organization_id IN (
    SELECT id FROM organizations 
    WHERE name LIKE 'Mon Entreprise%' OR name LIKE 'Test%'
  );
  
  DELETE FROM organizations
  WHERE name LIKE 'Mon Entreprise%' OR name LIKE 'Test%';
  
  RAISE NOTICE '   ✅ Nettoyage terminé';
  RAISE NOTICE '';
  
  -- 3. Créer une nouvelle organisation
  RAISE NOTICE '🏢 Création d''une nouvelle organisation...';
  
  INSERT INTO organizations (
    name,
    type,
    created_by,
    created_at,
    updated_at,
    is_deleted
  ) VALUES (
    'Mon Entreprise',
    'mechanic',
    v_user_id,
    NOW(),
    NOW(),
    false
  )
  RETURNING id INTO v_org_id;
  
  RAISE NOTICE '   ✅ Organisation créée !';
  RAISE NOTICE '   🆔 ID: %', v_org_id;
  RAISE NOTICE '   🏢 Nom: Mon Entreprise';
  RAISE NOTICE '   🔧 Type: Mécanique et Carrosserie';
  RAISE NOTICE '';
  
  -- 4. Attendre un instant pour le trigger
  RAISE NOTICE '⏳ Attente du trigger...';
  PERFORM pg_sleep(1);
  
  -- 5. Vérifier si le membre a été créé par le trigger
  SELECT EXISTS(
    SELECT 1 FROM organization_members 
    WHERE organization_id = v_org_id 
    AND user_id = v_user_id
  ) INTO v_member_exists;
  
  IF v_member_exists THEN
    RAISE NOTICE '   ✅ Membre créé automatiquement par le trigger';
    RAISE NOTICE '   🔧 Mise à jour du rôle à ADMIN...';
    
    UPDATE organization_members
    SET role = 'admin', updated_at = NOW()
    WHERE organization_id = v_org_id AND user_id = v_user_id;
    
    RAISE NOTICE '   👑 Rôle mis à jour : ADMIN';
  ELSE
    RAISE NOTICE '   ⚠️  Le trigger n''a pas créé le membre';
    RAISE NOTICE '   🔧 Création manuelle...';
    
    INSERT INTO organization_members (
      organization_id,
      user_id,
      role,
      created_at,
      updated_at
    ) VALUES (
      v_org_id,
      v_user_id,
      'admin',
      NOW(),
      NOW()
    );
    
    RAISE NOTICE '   ✅ Membre créé manuellement avec le rôle ADMIN';
  END IF;
  
  RAISE NOTICE '';
  
  -- 6. Vérification finale
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ VÉRIFICATION FINALE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  RAISE NOTICE '📊 Résultat de la requête utilisée par l''application :';
  RAISE NOTICE '';
  RAISE NOTICE 'SELECT o.*, om.role';
  RAISE NOTICE 'FROM organizations o';
  RAISE NOTICE 'JOIN organization_members om ON o.id = om.organization_id';
  RAISE NOTICE 'WHERE om.user_id = ''%''', v_user_id;
  RAISE NOTICE 'AND o.is_deleted = false';
  RAISE NOTICE '';
  
  -- Simuler la requête exacte de l'application
  DECLARE
    org_rec RECORD;
    org_found BOOLEAN := false;
  BEGIN
    FOR org_rec IN
      SELECT 
        o.id,
        o.name,
        o.type,
        om.role,
        o.created_at
      FROM organizations o
      JOIN organization_members om ON o.id = om.organization_id
      WHERE om.user_id = v_user_id
      AND o.is_deleted = false
      ORDER BY o.created_at DESC
    LOOP
      org_found := true;
      RAISE NOTICE '   ✅ Organisation trouvée :';
      RAISE NOTICE '      🏢 Nom: %', org_rec.name;
      RAISE NOTICE '      🔧 Type: %', org_rec.type;
      RAISE NOTICE '      👑 Rôle: % %', 
        org_rec.role,
        CASE WHEN org_rec.role = 'admin' THEN '✅ ADMIN' ELSE '❌' END;
      RAISE NOTICE '';
    END LOOP;
    
    IF NOT org_found THEN
      RAISE NOTICE '   ❌ AUCUNE organisation trouvée !';
      RAISE NOTICE '';
      RAISE NOTICE '   🚨 PROBLÈME : Les politiques RLS bloquent l''accès';
      RAISE NOTICE '';
      RAISE NOTICE '   🔧 SOLUTION :';
      RAISE NOTICE '      1. Vérifiez les politiques RLS dans Supabase';
      RAISE NOTICE '      2. Assurez-vous que auth.uid() retourne le bon ID';
      RAISE NOTICE '      3. Vérifiez que les politiques permettent la lecture';
      RAISE NOTICE '';
    ELSE
      RAISE NOTICE '════════════════════════════════════════════════════════';
      RAISE NOTICE '🎉 SUCCÈS COMPLET !';
      RAISE NOTICE '════════════════════════════════════════════════════════';
      RAISE NOTICE '';
      RAISE NOTICE '🎯 PROCHAINES ÉTAPES :';
      RAISE NOTICE '';
      RAISE NOTICE '   1️⃣  Ouvrez votre application';
      RAISE NOTICE '   2️⃣  Appuyez sur F12 pour ouvrir la console';
      RAISE NOTICE '   3️⃣  Tapez : localStorage.clear()';
      RAISE NOTICE '   4️⃣  Appuyez sur Ctrl+Shift+R pour vider le cache';
      RAISE NOTICE '   5️⃣  Déconnectez-vous';
      RAISE NOTICE '   6️⃣  Reconnectez-vous avec : %', v_user_email;
      RAISE NOTICE '   7️⃣  Vous devriez voir votre organisation !';
      RAISE NOTICE '';
      RAISE NOTICE '   📊 Dans la console, vous devriez voir :';
      RAISE NOTICE '      🏢 Organizations loaded: Array(1)';
      RAISE NOTICE '      👑 Has admin role? true';
      RAISE NOTICE '';
      RAISE NOTICE '════════════════════════════════════════════════════════';
    END IF;
  END;
  
  RAISE NOTICE '';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '';
    RAISE NOTICE '❌ ERREUR : %', SQLERRM;
    RAISE NOTICE '';
    RAISE NOTICE 'Détails :';
    RAISE NOTICE '%', SQLSTATE;
    RAISE NOTICE '';
END $$;
