-- ========================================
-- NETTOYAGE UTILISATEURS EN DOUBLE
-- Date : 11 Janvier 2026
-- ========================================

-- 🔍 1. DIAGNOSTIC : Voir tous les utilisateurs
SELECT 
  id,
  email,
  raw_user_meta_data->>'name' as name,
  created_at
FROM auth.users
ORDER BY created_at DESC;

-- 🔍 2. VOIR LES DOUBLONS
SELECT 
  email,
  COUNT(*) as count
FROM auth.users
GROUP BY email
HAVING COUNT(*) > 1;

-- ⚠️ 3. SUPPRIMER UN UTILISATEUR SPÉCIFIQUE (si nécessaire)
-- ATTENTION : Remplacez l'email par celui qui pose problème
-- DÉCOMMENTEZ LA LIGNE CI-DESSOUS POUR EXÉCUTER :

-- DELETE FROM auth.users WHERE email = 'sci.babyboss@gmail.com';

-- ✅ 4. VÉRIFICATION APRÈS SUPPRESSION
SELECT 
  email,
  id,
  created_at
FROM auth.users
WHERE email LIKE '%sci%' OR email LIKE '%baby%';

-- 📝 5. NETTOYER LES user_profiles ORPHELINS
-- (profiles sans utilisateur auth correspondant)
DELETE FROM user_profiles
WHERE id NOT IN (SELECT id FROM auth.users);

-- ✅ 6. VÉRIFICATION FINALE
SELECT 
  COUNT(*) as total_users_auth
FROM auth.users;

SELECT 
  COUNT(*) as total_user_profiles
FROM user_profiles;

-- Les deux nombres devraient être identiques !

-- 🎯 NOTES IMPORTANTES :
-- 1. Toujours faire un DIAGNOSTIC (étapes 1 & 2) avant de supprimer
-- 2. Ne supprimez que les utilisateurs qui posent vraiment problème
-- 3. Après suppression, l'utilisateur pourra se réinscrire avec le même email
