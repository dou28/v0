-- ============================================
-- CONFIGURATION FINALE - BASÉE SUR TA STRUCTURE
-- ============================================

-- ÉTAPE 1: Vérifier ton profil actuel
SELECT id, email, name, role, created_at
FROM user_profiles
WHERE email = 'duncan.cordier1@gmail.com';

-- ÉTAPE 2: Te mettre ADMIN (au lieu de 'user')
UPDATE user_profiles
SET role = 'admin'
WHERE email = 'duncan.cordier1@gmail.com';

-- ÉTAPE 3: Vérifier que ça a fonctionné
SELECT id, email, name, role
FROM user_profiles
WHERE email = 'duncan.cordier1@gmail.com';
-- ✅ Tu dois voir role = 'admin'

-- ÉTAPE 4: Mettre ton rôle à 'admin' dans organization_members
UPDATE organization_members
SET role = 'admin'
WHERE user_id = (
  SELECT id FROM user_profiles WHERE email = 'duncan.cordier1@gmail.com'
);

-- ÉTAPE 5: Vérifier tes rôles dans toutes les organisations
SELECT
  om.role as "rôle_organisation",
  up.email,
  up.role as "rôle_global",
  o.name as "nom_organisation",
  o.type as "type_organisation"
FROM organization_members om
JOIN user_profiles up ON om.user_id = up.id
JOIN organizations o ON om.organization_id = o.id
WHERE up.email = 'duncan.cordier1@gmail.com';

-- ÉTAPE 6 (OPTIONNEL): Voir tous les utilisateurs et leurs rôles
SELECT
  email,
  name,
  role,
  is_online,
  last_seen
FROM user_profiles
ORDER BY created_at DESC;

-- ============================================
-- RÉSULTAT ATTENDU:
-- - user_profiles.role = 'admin'
-- - organization_members.role = 'admin'
-- ============================================
