-- ============================================
-- SCRIPT DE CONFIGURATION DES RÔLES
-- Pour Gestion MCO - Custom Fields Admin
-- ============================================

-- 1. VÉRIFIER LA STRUCTURE ACTUELLE
-- Copie cette requête pour voir les colonnes actuelles de user_profiles
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'user_profiles'
ORDER BY ordinal_position;

-- 2. AJOUTER LA COLONNE ROLE SI ELLE N'EXISTE PAS
-- Ajoute la colonne 'role' à la table user_profiles
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member';

-- Commentaire sur la colonne
COMMENT ON COLUMN user_profiles.role IS 'Rôle global de l''utilisateur: admin ou member';

-- 3. VÉRIFIER LA STRUCTURE DE ORGANIZATION_MEMBERS
-- Vérifie si la table organization_members a la colonne role
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'organization_members'
ORDER BY ordinal_position;

-- 4. AJOUTER LA COLONNE ROLE À ORGANIZATION_MEMBERS SI ELLE N'EXISTE PAS
-- Ajoute la colonne 'role' pour les rôles par organisation
ALTER TABLE organization_members
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member';

-- Commentaire sur la colonne
COMMENT ON COLUMN organization_members.role IS 'Rôle dans l''organisation: admin, member, ou creator';

-- 5. DÉFINIR TON COMPTE COMME ADMIN
-- Remplace 'duncan.cordier1@gmail.com' par ton email si différent
UPDATE user_profiles
SET role = 'admin'
WHERE email = 'duncan.cordier1@gmail.com';

-- 6. VÉRIFIER QUE ÇA A FONCTIONNÉ
-- Cette requête doit retourner ton profil avec role = 'admin'
SELECT id, email, name, role, created_at
FROM user_profiles
WHERE email = 'duncan.cordier1@gmail.com';

-- 7. OPTIONNEL - DÉFINIR TON RÔLE ADMIN DANS TOUTES LES ORGANISATIONS
-- Ceci te donne les droits admin dans toutes les organisations où tu es membre
UPDATE organization_members
SET role = 'admin'
WHERE user_id = (
  SELECT id FROM user_profiles WHERE email = 'duncan.cordier1@gmail.com'
);

-- 8. VÉRIFIER TES RÔLES DANS LES ORGANISATIONS
SELECT
  om.id,
  om.user_id,
  om.organization_id,
  om.role as "rôle_organisation",
  up.email,
  up.role as "rôle_global"
FROM organization_members om
JOIN user_profiles up ON om.user_id = up.id
WHERE up.email = 'duncan.cordier1@gmail.com';

-- 9. CRÉER UN INDEX POUR AMÉLIORER LES PERFORMANCES
-- Index sur la colonne role pour des requêtes plus rapides
CREATE INDEX IF NOT EXISTS idx_user_profiles_role ON user_profiles(role);
CREATE INDEX IF NOT EXISTS idx_organization_members_role ON organization_members(role);

-- 10. POLITIQUE DE SÉCURITÉ RLS (Row Level Security)
-- Active RLS si ce n'est pas déjà fait
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;

-- Politique: Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile"
ON user_profiles FOR SELECT
USING (auth.uid() = id);

-- Politique: Les utilisateurs peuvent voir les membres de leurs organisations
CREATE POLICY "Users can view organization members"
ON organization_members FOR SELECT
USING (
  user_id = auth.uid()
  OR organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

-- ============================================
-- REQUÊTES DE DIAGNOSTIC
-- ============================================

-- Voir tous les utilisateurs et leurs rôles
SELECT
  id,
  email,
  name,
  role,
  created_at
FROM user_profiles
ORDER BY created_at DESC;

-- Voir tous les membres d'organisations et leurs rôles
SELECT
  up.email,
  up.name,
  up.role as "rôle_global",
  om.role as "rôle_organisation",
  o.name as "nom_organisation"
FROM organization_members om
JOIN user_profiles up ON om.user_id = up.id
JOIN organizations o ON om.organization_id = o.id
ORDER BY o.name, up.email;

-- Compter les admins vs membres
SELECT
  role,
  COUNT(*) as "nombre"
FROM user_profiles
GROUP BY role;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
