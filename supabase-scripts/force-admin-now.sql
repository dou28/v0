-- ============================================================================
-- FORCER LE RÔLE ADMIN IMMÉDIATEMENT
-- ============================================================================
-- Ce script force TOUS les rôles à devenir admin pour garantir l'accès
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '👑 FORCER LE RÔLE ADMIN - MODE FORCÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Mettre à jour TOUS les membres à admin (même les membres simples)
DO $$
DECLARE
  updated_count INTEGER := 0;
  member_rec RECORD;
BEGIN
  RAISE NOTICE '🔄 Mise à jour de TOUS les membres en admin...';
  RAISE NOTICE '';
  
  -- Afficher l'état AVANT
  RAISE NOTICE '📊 AVANT LA MISE À JOUR :';
  FOR member_rec IN
    SELECT 
      au.email,
      o.name as org_name,
      om.role,
      o.is_deleted
    FROM organization_members om
    JOIN organizations o ON om.organization_id = o.id
    JOIN auth.users au ON om.user_id = au.id
    ORDER BY au.email, o.name
  LOOP
    RAISE NOTICE '   • % → % : %', 
      member_rec.email, 
      member_rec.org_name, 
      member_rec.role;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '🔧 APPLICATION DES MODIFICATIONS...';
  RAISE NOTICE '';
  
  -- Mettre à jour TOUS les rôles en admin
  UPDATE public.organization_members
  SET role = 'admin', updated_at = NOW();
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RAISE NOTICE '✅ % ligne(s) mise(s) à jour', updated_count;
  RAISE NOTICE '';
  
  -- Afficher l'état APRÈS
  RAISE NOTICE '📊 APRÈS LA MISE À JOUR :';
  FOR member_rec IN
    SELECT 
      au.email,
      o.name as org_name,
      om.role,
      o.is_deleted
    FROM organization_members om
    JOIN organizations o ON om.organization_id = o.id
    JOIN auth.users au ON om.user_id = au.id
    ORDER BY au.email, o.name
  LOOP
    RAISE NOTICE '   • % → % : % 👑', 
      member_rec.email, 
      member_rec.org_name, 
      member_rec.role;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ SUCCÈS ! Tous les utilisateurs sont maintenant admin';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Vérification finale avec la requête exacte de l'application
DO $$
DECLARE
  result_rec RECORD;
  user_id_to_test UUID;
  org_count INTEGER := 0;
  admin_count INTEGER := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔍 TEST AVEC LA REQUÊTE DE L''APPLICATION :';
  RAISE NOTICE '';
  
  -- Prendre chaque utilisateur
  FOR user_id_to_test IN
    SELECT id FROM auth.users
  LOOP
    SELECT email INTO result_rec FROM auth.users WHERE id = user_id_to_test;
    
    RAISE NOTICE '👤 Utilisateur : %', result_rec.email;
    RAISE NOTICE '   Organisations visibles :';
    
    org_count := 0;
    admin_count := 0;
    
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
      org_count := org_count + 1;
      
      RAISE NOTICE '      %️⃣  % (%) - Rôle: % %',
        org_count,
        result_rec.name,
        result_rec.type,
        result_rec.role,
        CASE WHEN result_rec.role = 'admin' THEN '👑' ELSE '' END;
      
      IF result_rec.role = 'admin' THEN
        admin_count := admin_count + 1;
      END IF;
    END LOOP;
    
    RAISE NOTICE '';
    
    IF admin_count > 0 THEN
      RAISE NOTICE '   ✅ organizations.some((org) => org.role === "admin") = TRUE';
      RAISE NOTICE '   ✅ Le bouton "Panneau d''administration" DEVRAIT s''afficher';
    ELSE
      RAISE NOTICE '   ❌ organizations.some((org) => org.role === "admin") = FALSE';
      RAISE NOTICE '   ❌ Le bouton ne s''affichera PAS';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '   ────────────────────────────────────────────────';
    RAISE NOTICE '';
  END LOOP;
END $$;

-- Instructions finales
DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🎯 INSTRUCTIONS IMPORTANTES';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '1️⃣  Ouvrez la console du navigateur (F12)';
  RAISE NOTICE '2️⃣  Déconnectez-vous de l''application';
  RAISE NOTICE '3️⃣  Videz le cache : Ctrl+Shift+R (Windows) ou Cmd+Shift+R (Mac)';
  RAISE NOTICE '4️⃣  Reconnectez-vous';
  RAISE NOTICE '5️⃣  Dans la console, tapez : localStorage.clear()';
  RAISE NOTICE '6️⃣  Rechargez la page (F5)';
  RAISE NOTICE '7️⃣  Reconnectez-vous à nouveau';
  RAISE NOTICE '';
  RAISE NOTICE '🔍 Pour déboguer, tapez dans la console :';
  RAISE NOTICE '   console.log(organizations)';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
