-- ====================================
-- SCRIPT: Corriger et créer les accès user_organization_access
-- Description: Script pour créer les accès initiaux avec l'ID utilisateur
-- ====================================

-- ÉTAPE 1: Trouver votre user_id
-- Exécutez cette requête pour voir tous les utilisateurs
SELECT id, email, created_at
FROM auth.users
ORDER BY created_at DESC;

-- Copiez l'ID de votre utilisateur depuis le résultat ci-dessus

-- ====================================
-- ÉTAPE 2: Créer les accès pour votre utilisateur
-- ====================================

-- Remplacez 'VOTRE-USER-ID' par l'ID que vous avez copié à l'étape 1
-- Exemple: 'a1b2c3d4-5678-90ab-cdef-1234567890ab'

-- Option A: Donner accès admin à TOUTES les organisations
INSERT INTO public.user_organization_access (user_id, organization_id, role)
SELECT
  'VOTRE-USER-ID'::uuid as user_id,
  id as organization_id,
  'admin' as role
FROM public.organizations
ON CONFLICT (user_id, organization_id) DO UPDATE
SET role = EXCLUDED.role;

-- Option B: Donner accès admin à UNE organisation spécifique
-- Décommentez et remplacez les valeurs
/*
INSERT INTO public.user_organization_access (user_id, organization_id, role)
VALUES (
  'VOTRE-USER-ID'::uuid,
  'ID-DE-VOTRE-ORGANISATION'::uuid,
  'admin'
)
ON CONFLICT (user_id, organization_id) DO UPDATE
SET role = EXCLUDED.role;
*/

-- ====================================
-- ÉTAPE 3: Vérifier les accès créés
-- ====================================

-- Voir tous les accès
SELECT
  uoa.id,
  u.email as user_email,
  o.name as organization_name,
  uoa.role,
  uoa.created_at
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id
ORDER BY uoa.created_at DESC;

-- ====================================
-- EXEMPLE COMPLET AVEC VALEURS RÉELLES
-- ====================================

-- Si votre user_id est: a1b2c3d4-5678-90ab-cdef-1234567890ab
-- Alors la commande serait:

/*
INSERT INTO public.user_organization_access (user_id, organization_id, role)
SELECT
  'a1b2c3d4-5678-90ab-cdef-1234567890ab'::uuid as user_id,
  id as organization_id,
  'admin' as role
FROM public.organizations
ON CONFLICT (user_id, organization_id) DO UPDATE
SET role = EXCLUDED.role;
*/

-- ====================================
-- SCRIPT RAPIDE: Trouver et créer automatiquement
-- ====================================

-- Ce script trouve le premier utilisateur créé et lui donne accès admin à toutes les organisations
-- ⚠️ ATTENTION: Utilisez ceci seulement si vous êtes le seul utilisateur

DO $$
DECLARE
  first_user_id uuid;
BEGIN
  -- Récupérer le premier utilisateur créé
  SELECT id INTO first_user_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;

  -- Afficher l'ID trouvé
  RAISE NOTICE 'User ID trouvé: %', first_user_id;

  -- Créer les accès pour toutes les organisations
  INSERT INTO public.user_organization_access (user_id, organization_id, role)
  SELECT
    first_user_id as user_id,
    id as organization_id,
    'admin' as role
  FROM public.organizations
  ON CONFLICT (user_id, organization_id) DO UPDATE
  SET role = EXCLUDED.role;

  -- Afficher le nombre d'accès créés
  RAISE NOTICE 'Accès créés pour % organisations', (SELECT COUNT(*) FROM public.organizations);
END $$;

-- Vérifier le résultat
SELECT
  uoa.id,
  u.email as user_email,
  o.name as organization_name,
  uoa.role
FROM public.user_organization_access uoa
LEFT JOIN auth.users u ON u.id = uoa.user_id
LEFT JOIN public.organizations o ON o.id = uoa.organization_id;
