-- ============================================
-- AJOUT DU RÔLE 'LECTEUR' (READER)
-- Pour Gestion MCO - Rôle lecture seule
-- ============================================

-- 1. VÉRIFIER LA CONTRAINTE ACTUELLE SUR user_profiles.role
SELECT constraint_name, check_clause
FROM information_schema.check_constraints
WHERE constraint_schema = 'public'
  AND constraint_name LIKE '%role%'
  AND table_name = 'user_profiles';

-- 2. SUPPRIMER L'ANCIENNE CONTRAINTE (si elle existe)
-- Remplacez 'user_profiles_role_check' par le nom trouvé à l'étape 1
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_schema = 'public'
      AND constraint_name LIKE '%role%'
      AND table_name = 'user_profiles'
  ) THEN
    ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check;
  END IF;
END $$;

-- 3. AJOUTER LA NOUVELLE CONTRAINTE AVEC 'reader'
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('admin', 'manager', 'user', 'reader'));

-- 4. VÉRIFIER LA CONTRAINTE SUR organization_members.role
SELECT constraint_name, check_clause
FROM information_schema.check_constraints
WHERE constraint_schema = 'public'
  AND constraint_name LIKE '%role%'
  AND table_name = 'organization_members';

-- 5. SUPPRIMER ET RECRÉER LA CONTRAINTE POUR organization_members
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.check_constraints
    WHERE constraint_schema = 'public'
      AND constraint_name LIKE '%role%'
      AND table_name = 'organization_members'
  ) THEN
    ALTER TABLE organization_members DROP CONSTRAINT IF EXISTS organization_members_role_check;
  END IF;
END $$;

-- 6. AJOUTER 'reader' à organization_members
ALTER TABLE organization_members
ADD CONSTRAINT organization_members_role_check
CHECK (role IN ('creator', 'admin', 'member', 'reader'));

-- 7. COMMENTAIRE SUR LES RÔLES
COMMENT ON COLUMN user_profiles.role IS 'Rôle global: admin, manager, user, ou reader (lecture seule)';
COMMENT ON COLUMN organization_members.role IS 'Rôle dans l''organisation: creator, admin, member, ou reader (lecture seule)';

-- 8. OPTIONNEL : Créer un utilisateur de test avec le rôle reader
-- Décommentez les lignes suivantes si vous souhaitez créer un utilisateur de test
/*
INSERT INTO user_profiles (id, email, name, role)
VALUES (
  gen_random_uuid(),
  'lecteur.test@example.com',
  'Lecteur Test',
  'reader'
)
ON CONFLICT (id) DO NOTHING;
*/

-- 9. VÉRIFIER LA CRÉATION
SELECT id, email, name, role, created_at
FROM user_profiles
WHERE role = 'reader';

-- ============================================
-- INFORMATION : PERMISSIONS DU RÔLE LECTEUR
-- ============================================
-- Le rôle 'reader' aura les permissions suivantes (à implémenter dans le code) :
-- ✅ PEUT : Voir tous les tableaux de bord
-- ✅ PEUT : Voir la liste des véhicules
-- ✅ PEUT : Voir les détails d'un véhicule
-- ✅ PEUT : Voir la liste des chauffeurs
-- ✅ PEUT : Voir les détails d'un chauffeur
-- ❌ NE PEUT PAS : Ajouter, Modifier ou Supprimer quoi que ce soit
-- ❌ NE PEUT PAS : Accéder aux paramètres sensibles
-- ❌ NE PEUT PAS : Gérer les accès utilisateurs
