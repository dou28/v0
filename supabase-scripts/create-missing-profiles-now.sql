-- ============================================================================
-- CRÉATION IMMÉDIATE DES PROFILS MANQUANTS
-- ============================================================================
-- Ce script crée tous les profils manquants et retourne le résultat
-- ============================================================================

-- Créer les profils manquants
INSERT INTO public.user_profiles (id, name, is_online, last_seen)
SELECT 
  au.id,
  COALESCE(
    au.raw_user_meta_data->>'name',
    au.email,
    'Utilisateur'
  ) as name,
  false as is_online,
  NOW() as last_seen
FROM auth.users au
LEFT JOIN public.user_profiles up ON au.id = up.id
WHERE up.id IS NULL
RETURNING 
  id,
  name,
  'Profil créé avec succès ✅' as statut;

-- Vérification finale
SELECT 
  'VÉRIFICATION FINALE' as titre,
  (SELECT COUNT(*) FROM auth.users) as total_utilisateurs,
  (SELECT COUNT(*) FROM public.user_profiles) as total_profils,
  (SELECT COUNT(*) 
   FROM auth.users au
   LEFT JOIN public.user_profiles up ON au.id = up.id
   WHERE up.id IS NULL) as profils_manquants,
  CASE 
    WHEN (SELECT COUNT(*) 
          FROM auth.users au
          LEFT JOIN public.user_profiles up ON au.id = up.id
          WHERE up.id IS NULL) = 0 
    THEN '✅ PARFAIT - Tous les profils existent !'
    ELSE '❌ Il reste des profils manquants'
  END as resultat;
