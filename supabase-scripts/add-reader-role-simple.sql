-- ============================================
-- AJOUT DU RÔLE 'LECTEUR' (READER) - VERSION SIMPLE
-- Pour Gestion MCO - Rôle lecture seule
-- ============================================

-- 1. Supprimer les anciennes contraintes (ignore l'erreur si elles n'existent pas)
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check;
ALTER TABLE organization_members DROP CONSTRAINT IF EXISTS organization_members_role_check;

-- 2. Ajouter les nouvelles contraintes avec 'reader'
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('admin', 'manager', 'user', 'reader'));

ALTER TABLE organization_members
ADD CONSTRAINT organization_members_role_check
CHECK (role IN ('creator', 'admin', 'member', 'reader'));

-- 3. Ajouter des commentaires
COMMENT ON COLUMN user_profiles.role IS 'Rôle global: admin, manager, user, ou reader (lecture seule)';
COMMENT ON COLUMN organization_members.role IS 'Rôle dans l''organisation: creator, admin, member, ou reader (lecture seule)';

-- 4. Vérification finale
SELECT 'Contraintes mises à jour avec succès !' AS message;
SELECT 'Vous pouvez maintenant créer des utilisateurs avec le rôle "reader"' AS info;
