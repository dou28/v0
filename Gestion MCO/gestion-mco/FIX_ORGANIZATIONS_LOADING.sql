-- ============================================================================
-- FIX : Problème chargement organisations
-- ============================================================================
-- Ce script diagnostique et corrige les problèmes de chargement d'organisations
-- ============================================================================

-- 1. Vérifier les organisations existantes
DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '📊 DIAGNOSTIC ORGANISATIONS';
  RAISE NOTICE '============================================';
END $$;

-- Afficher toutes les organisations
SELECT 
  id,
  name,
  type,
  status,
  is_deleted,
  created_at
FROM organizations
ORDER BY created_at DESC;

-- 2. Vérifier les membres d'organisations
SELECT 
  om.user_id,
  om.organization_id,
  om.role,
  o.name as organization_name,
  o.type as organization_type,
  o.is_deleted
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
ORDER BY om.created_at DESC;

-- 3. Corriger les organisations marquées comme supprimées
UPDATE organizations
SET is_deleted = false
WHERE is_deleted = true;

-- 4. Vérifier qu'il n'y a pas de doublons dans organization_members
-- (peut causer des erreurs de chargement)
WITH duplicates AS (
  SELECT 
    user_id, 
    organization_id, 
    COUNT(*) as count
  FROM organization_members
  GROUP BY user_id, organization_id
  HAVING COUNT(*) > 1
)
SELECT * FROM duplicates;

-- 5. Si tu n'as AUCUNE organisation, en créer une par défaut
DO $$
DECLARE
  org_count INTEGER;
  new_org_id UUID;
  admin_user_id UUID;
BEGIN
  -- Compter les organisations actives
  SELECT COUNT(*) INTO org_count
  FROM organizations
  WHERE is_deleted = false OR is_deleted IS NULL;
  
  IF org_count = 0 THEN
    RAISE NOTICE '⚠️ Aucune organisation trouvée - Création organisation par défaut...';
    
    -- Récupérer le premier utilisateur (toi)
    SELECT id INTO admin_user_id
    FROM auth.users
    ORDER BY created_at ASC
    LIMIT 1;
    
    IF admin_user_id IS NOT NULL THEN
      -- Créer une organisation par défaut
      INSERT INTO organizations (name, type, status, is_deleted, created_by)
      VALUES ('Marchand & CO', 'entreprise', 'active', false, admin_user_id)
      RETURNING id INTO new_org_id;
      
      -- Ajouter l'utilisateur comme créateur
      INSERT INTO organization_members (organization_id, user_id, role)
      VALUES (new_org_id, admin_user_id, 'creator')
      ON CONFLICT (organization_id, user_id) DO NOTHING;
      
      RAISE NOTICE '✅ Organisation créée : Marchand & CO (ID: %)', new_org_id;
      RAISE NOTICE '✅ Utilisateur ajouté comme créateur';
    ELSE
      RAISE NOTICE '❌ Aucun utilisateur trouvé';
    END IF;
  ELSE
    RAISE NOTICE '✅ % organisation(s) trouvée(s)', org_count;
  END IF;
END $$;

-- 6. Vérifier les permissions RLS (Row Level Security)
-- Si RLS bloque l'accès, ça peut causer "Aucune organisation trouvée"
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '🔒 VÉRIFICATION PERMISSIONS RLS';
  RAISE NOTICE '============================================';
  
  -- Vérifier si RLS est activé sur organizations
  IF EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'organizations'
    AND rowsecurity = true
  ) THEN
    RAISE NOTICE '⚠️ RLS activé sur organizations';
    RAISE NOTICE 'Vérifier que les policies permettent SELECT';
  ELSE
    RAISE NOTICE '✅ RLS désactivé sur organizations';
  END IF;
  
  -- Vérifier si RLS est activé sur organization_members
  IF EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'organization_members'
    AND rowsecurity = true
  ) THEN
    RAISE NOTICE '⚠️ RLS activé sur organization_members';
    RAISE NOTICE 'Vérifier que les policies permettent SELECT';
  ELSE
    RAISE NOTICE '✅ RLS désactivé sur organization_members';
  END IF;
END $$;

-- 7. Résultat final
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ DIAGNOSTIC TERMINÉ';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Prochaines étapes :';
  RAISE NOTICE '  1. Vérifier les résultats ci-dessus';
  RAISE NOTICE '  2. Rafraîchir le Dashboard (Ctrl+R)';
  RAISE NOTICE '  3. Réessayer la connexion';
  RAISE NOTICE '';
  RAISE NOTICE 'Si le problème persiste :';
  RAISE NOTICE '  - Vider le cache navigateur (Ctrl+Shift+Delete)';
  RAISE NOTICE '  - Vérifier console navigateur (F12)';
  RAISE NOTICE '';
END $$;
