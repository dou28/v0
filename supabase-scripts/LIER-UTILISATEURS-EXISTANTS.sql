-- ====================================
-- SCRIPT: Lier les utilisateurs existants aux organisations
-- Description: Crée les liens manquants dans user_organization_access
-- ====================================

-- Voir les utilisateurs actuels
SELECT
  'Utilisateurs actuels:' as info,
  id,
  email,
  created_at
FROM auth.users
ORDER BY created_at;

-- Voir les organisations actuelles
SELECT
  'Organisations actuelles:' as info,
  id,
  name,
  created_at
FROM public.organizations
ORDER BY created_at;

-- Voir les accès actuels
SELECT
  'Accès actuels:' as info,
  uoa.id,
  u.email,
  o.name,
  uoa.role
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id;

-- ====================================
-- SOLUTION: Lier tous les utilisateurs à toutes les organisations
-- ====================================

-- Donner accès admin à TOUS les utilisateurs pour TOUTES les organisations
INSERT INTO public.user_organization_access (user_id, organization_id, role)
SELECT
  u.id as user_id,
  o.id as organization_id,
  'admin' as role
FROM auth.users u
CROSS JOIN public.organizations o
ON CONFLICT (user_id, organization_id)
DO UPDATE SET role = EXCLUDED.role;

-- Message de confirmation
DO $$
DECLARE
  user_count integer;
  org_count integer;
  access_count integer;
BEGIN
  SELECT COUNT(*) INTO user_count FROM auth.users;
  SELECT COUNT(*) INTO org_count FROM public.organizations;
  SELECT COUNT(*) INTO access_count FROM public.user_organization_access;

  RAISE NOTICE '================================================';
  RAISE NOTICE '  ✅ Liaison terminée!';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Utilisateurs: %', user_count;
  RAISE NOTICE 'Organisations: %', org_count;
  RAISE NOTICE 'Accès créés: %', access_count;
  RAISE NOTICE '================================================';
END $$;

-- Vérification finale: Voir tous les accès créés
SELECT
  u.email as "Email Utilisateur",
  o.name as "Organisation",
  uoa.role as "Rôle",
  uoa.created_at as "Créé le"
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
ORDER BY u.email, o.name;
