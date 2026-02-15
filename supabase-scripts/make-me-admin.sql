-- ============================================================================
-- PROMOTION EN ADMINISTRATEUR
-- ============================================================================
-- Ce script vous donne le rôle admin sur TOUTES vos organisations
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '👑 PROMOTION EN ADMINISTRATEUR';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Méthode 1 : Promouvoir un utilisateur spécifique par email
-- Décommentez et modifiez l'email ci-dessous si nécessaire
/*
DO $$
DECLARE
  target_user_id UUID;
  target_email TEXT := 'votre.email@exemple.com'; -- ⚠️ MODIFIEZ CETTE LIGNE
  updated_count INTEGER := 0;
BEGIN
  -- Trouver l'ID de l'utilisateur par email
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE email = target_email;
  
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION '❌ Aucun utilisateur trouvé avec l''email : %', target_email;
  END IF;
  
  RAISE NOTICE '👤 Utilisateur trouvé : % (ID: %)', target_email, target_user_id;
  RAISE NOTICE '';
  
  -- Mettre à jour tous les rôles en admin
  UPDATE public.organization_members
  SET role = 'admin', updated_at = NOW()
  WHERE user_id = target_user_id;
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RAISE NOTICE '✅ % organisation(s) mise(s) à jour', updated_count;
  RAISE NOTICE '';
END $$;
*/

-- Méthode 2 : Promouvoir TOUS les créateurs en admin (RECOMMANDÉ)
DO $$
DECLARE
  user_rec RECORD;
  org_rec RECORD;
  total_updated INTEGER := 0;
BEGIN
  RAISE NOTICE '🔄 Promotion de tous les créateurs en administrateurs...';
  RAISE NOTICE '';
  
  FOR user_rec IN
    SELECT DISTINCT 
      au.id,
      au.email,
      up.name
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    WHERE au.id IN (
      SELECT DISTINCT user_id 
      FROM public.organization_members 
      WHERE role = 'creator'
    )
  LOOP
    RAISE NOTICE '👤 Traitement de : % (%)', 
      COALESCE(user_rec.name, user_rec.email), 
      user_rec.email;
    
    FOR org_rec IN
      UPDATE public.organization_members
      SET role = 'admin', updated_at = NOW()
      WHERE user_id = user_rec.id AND role = 'creator'
      RETURNING organization_id, role
    LOOP
      total_updated := total_updated + 1;
      RAISE NOTICE '   ✅ Organisation % : creator → admin', org_rec.organization_id;
    END LOOP;
    
    RAISE NOTICE '';
  END LOOP;
  
  IF total_updated > 0 THEN
    RAISE NOTICE '════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ SUCCÈS !';
    RAISE NOTICE '════════════════════════════════════════════════════════';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Résumé :';
    RAISE NOTICE '   • % organisation(s) mise(s) à jour', total_updated;
    RAISE NOTICE '   • Tous les créateurs sont maintenant administrateurs';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 PROCHAINE ÉTAPE :';
    RAISE NOTICE '   Déconnectez-vous et reconnectez-vous pour voir';
    RAISE NOTICE '   le bouton "Panneau d''administration" apparaître !';
  ELSE
    RAISE NOTICE '⚠️  Aucune mise à jour effectuée';
    RAISE NOTICE '   • Vérifiez qu''il existe des créateurs dans la base';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Vérification finale
DO $$
DECLARE
  user_rec RECORD;
  org_rec RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🔍 VÉRIFICATION FINALE :';
  RAISE NOTICE '';
  
  FOR user_rec IN 
    SELECT 
      au.id,
      au.email,
      up.name
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    ORDER BY au.created_at
  LOOP
    RAISE NOTICE '👤 % (%)', COALESCE(user_rec.name, 'Utilisateur'), user_rec.email;
    
    FOR org_rec IN
      SELECT 
        o.name,
        om.role
      FROM public.organization_members om
      JOIN public.organizations o ON om.organization_id = o.id
      WHERE om.user_id = user_rec.id AND o.is_deleted = false
      ORDER BY o.name
    LOOP
      RAISE NOTICE '   • % : %', org_rec.name, 
        CASE 
          WHEN org_rec.role = 'admin' THEN '👑 ADMIN'
          WHEN org_rec.role = 'creator' THEN '🔨 CRÉATEUR'
          ELSE '👤 MEMBRE'
        END;
    END LOOP;
    RAISE NOTICE '';
  END LOOP;
END $$;
