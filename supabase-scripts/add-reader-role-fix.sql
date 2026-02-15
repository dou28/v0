-- ============================================
-- AJOUT DU RÔLE 'LECTEUR' (READER) - VERSION COMPATIBLE
-- Étape 1 : Mise à jour des données existantes
-- Étape 2 : Ajout de la contrainte
-- ============================================

-- ÉTAPE 1 : VÉRIFIER LES RÔLES EXISTANTS
SELECT DISTINCT role, COUNT(*) as count
FROM user_profiles
GROUP BY role
ORDER BY count DESC;

-- ÉTAPE 2 : METTRE À JOUR LES RÔLES INVALIDES
-- Convertir 'member' en 'user' (si vous avez des 'member')
UPDATE user_profiles
SET role = 'user'
WHERE role = 'member' OR role NOT IN ('admin', 'manager', 'user', 'reader');

-- ÉTAPE 3 : VÉRIFIER QUE TOUS LES RÔLES SONT MAINTENANT VALIDES
SELECT DISTINCT role, COUNT(*) as count
FROM user_profiles
GROUP BY role
ORDER BY count DESC;

-- ÉTAPE 4 : SUPPRIMER LES ANCIENNES CONTRAINTES
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check;
ALTER TABLE organization_members DROP CONSTRAINT IF EXISTS organization_members_role_check;

-- ÉTAPE 5 : AJOUTER LES NOUVELLES CONTRAINTES AVEC 'reader'
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('admin', 'manager', 'user', 'reader'));

ALTER TABLE organization_members
ADD CONSTRAINT organization_members_role_check
CHECK (role IN ('creator', 'admin', 'member', 'reader'));

-- ÉTAPE 6 : AJOUTER DES COMMENTAIRES
COMMENT ON COLUMN user_profiles.role IS 'Rôle global: admin, manager, user, ou reader (lecture seule)';
COMMENT ON COLUMN organization_members.role IS 'Rôle dans l''organisation: creator, admin, member, ou reader (lecture seule)';

-- ÉTAPE 7 : VÉRIFICATION FINALE
SELECT '✅ Contraintes mises à jour avec succès !' AS message;
SELECT 'Vous pouvez maintenant créer des utilisateurs avec le rôle "reader"' AS info;

-- Afficher le résumé des rôles
SELECT role, COUNT(*) as nombre_utilisateurs
FROM user_profiles
GROUP BY role
ORDER BY nombre_utilisateurs DESC;
