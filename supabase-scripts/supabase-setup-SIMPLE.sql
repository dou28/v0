-- ============================================
-- SCRIPT SIMPLIFIÉ - À EXÉCUTER LIGNE PAR LIGNE
-- Configuration des rôles pour Gestion MCO
-- ============================================

-- ÉTAPE 1: Ajouter la colonne role à user_profiles
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member';

-- ÉTAPE 2: Ajouter la colonne role à organization_members
ALTER TABLE organization_members
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member';

-- ÉTAPE 3: Te définir comme admin (REMPLACE L'EMAIL!)
UPDATE user_profiles
SET role = 'admin'
WHERE email = 'duncan.cordier1@gmail.com';

-- ÉTAPE 4: Vérifier que ça a fonctionné
SELECT id, email, name, role
FROM user_profiles
WHERE email = 'duncan.cordier1@gmail.com';

-- ÉTAPE 5: Te mettre admin dans toutes tes organisations
UPDATE organization_members
SET role = 'admin'
WHERE user_id = (
  SELECT id FROM user_profiles WHERE email = 'duncan.cordier1@gmail.com'
);

-- ÉTAPE 6: Vérifier tes rôles dans les organisations
SELECT
  om.role as "role_organisation",
  up.email,
  up.role as "role_global",
  o.name as "nom_organisation"
FROM organization_members om
JOIN user_profiles up ON om.user_id = up.id
LEFT JOIN organizations o ON om.organization_id = o.id
WHERE up.email = 'duncan.cordier1@gmail.com';

-- ============================================
-- SI TOUT FONCTIONNE, TU DEVRAIS VOIR:
-- - role = 'admin' dans user_profiles
-- - role = 'admin' dans organization_members
-- ============================================
