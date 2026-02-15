-- ============================================================================
-- VÉRIFICATION RAPIDE : Tout est-il corrigé ?
-- ============================================================================
-- Ce script retourne des résultats en tableau pour vérifier l'état
-- ============================================================================

-- Vue d'ensemble
SELECT 
  'STATISTIQUES' as section,
  'Utilisateurs auth.users' as metric,
  COUNT(*)::text as valeur
FROM auth.users

UNION ALL

SELECT 
  'STATISTIQUES',
  'Profils user_profiles',
  COUNT(*)::text
FROM public.user_profiles

UNION ALL

SELECT 
  'STATISTIQUES',
  'Profils manquants',
  COUNT(*)::text
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL

UNION ALL

SELECT 
  'SÉCURITÉ',
  'Politiques user_profiles',
  COUNT(*)::text
FROM pg_policies 
WHERE tablename = 'user_profiles'

UNION ALL

SELECT 
  'SÉCURITÉ',
  'Fonctions SECURITY DEFINER',
  COUNT(*)::text || '/3'
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname IN ('user_is_org_member', 'user_is_org_admin', 'get_user_org_ids')

UNION ALL

SELECT 
  'AUTOMATISATION',
  'Trigger on_auth_user_created',
  CASE WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN '✅ ACTIF'
    ELSE '❌ MANQUANT'
  END

UNION ALL

SELECT 
  'AUTOMATISATION',
  'Fonction create_user_profile',
  CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'create_user_profile')
    THEN '✅ EXISTE'
    ELSE '❌ MANQUANTE'
  END

ORDER BY section, metric;

-- Liste des politiques user_profiles
SELECT 
  '📋 POLITIQUES user_profiles' as info,
  policyname as nom_politique,
  cmd as commande
FROM pg_policies 
WHERE tablename = 'user_profiles'
ORDER BY policyname;

-- Utilisateurs sans profil (s'il y en a)
SELECT 
  '⚠️ UTILISATEURS SANS PROFIL' as alerte,
  au.email,
  au.created_at::date as date_creation
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
ORDER BY au.created_at DESC
LIMIT 10;
