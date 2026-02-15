-- ============================================================================
-- VÉRIFICATION DU STATUT ADMINISTRATEUR
-- ============================================================================
-- Ce script vérifie votre statut actuel dans les organisations
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DU STATUT ADMINISTRATEUR';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Afficher tous les utilisateurs et leurs rôles
DO $$
DECLARE
  user_rec RECORD;
  org_rec RECORD;
  user_count INTEGER := 0;
BEGIN
  RAISE NOTICE '📊 LISTE DES UTILISATEURS ET LEURS ORGANISATIONS :';
  RAISE NOTICE '';
  
  FOR user_rec IN 
    SELECT 
      au.id,
      au.email,
      up.name,
      au.created_at
    FROM auth.users au
    LEFT JOIN public.user_profiles up ON au.id = up.id
    ORDER BY au.created_at
  LOOP
    user_count := user_count + 1;
    RAISE NOTICE '👤 Utilisateur #% :', user_count;
    RAISE NOTICE '   • ID : %', user_rec.id;
    RAISE NOTICE '   • Email : %', user_rec.email;
    RAISE NOTICE '   • Nom : %', COALESCE(user_rec.name, 'Non défini');
    RAISE NOTICE '   • Créé le : %', user_rec.created_at;
    RAISE NOTICE '';
    RAISE NOTICE '   🏢 Organisations :';
    
    FOR org_rec IN
      SELECT 
        o.id,
        o.name,
        o.type,
        om.role,
        o.is_deleted,
        om.created_at
      FROM public.organization_members om
      JOIN public.organizations o ON om.organization_id = o.id
      WHERE om.user_id = user_rec.id
      ORDER BY om.created_at
    LOOP
      RAISE NOTICE '      • % (%) - Rôle: % %',
        org_rec.name,
        org_rec.type,
        org_rec.role,
        CASE WHEN org_rec.is_deleted THEN '❌ SUPPRIMÉE' ELSE '✅' END;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '   ────────────────────────────────────────────────';
    RAISE NOTICE '';
  END LOOP;
  
  IF user_count = 0 THEN
    RAISE NOTICE '⚠️  Aucun utilisateur trouvé';
  END IF;
END $$;

-- Statistiques
DO $$
DECLARE
  total_users INTEGER;
  total_orgs INTEGER;
  total_admins INTEGER;
  total_creators INTEGER;
  total_members INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_users FROM auth.users;
  SELECT COUNT(*) INTO total_orgs FROM public.organizations WHERE is_deleted = false;
  SELECT COUNT(*) INTO total_admins FROM public.organization_members WHERE role = 'admin';
  SELECT COUNT(*) INTO total_creators FROM public.organization_members WHERE role = 'creator';
  SELECT COUNT(*) INTO total_members FROM public.organization_members WHERE role = 'member';
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '📈 STATISTIQUES';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '👥 Total utilisateurs : %', total_users;
  RAISE NOTICE '🏢 Total organisations actives : %', total_orgs;
  RAISE NOTICE '';
  RAISE NOTICE '📊 Répartition des rôles :';
  RAISE NOTICE '   • Administrateurs : %', total_admins;
  RAISE NOTICE '   • Créateurs : %', total_creators;
  RAISE NOTICE '   • Membres : %', total_members;
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
