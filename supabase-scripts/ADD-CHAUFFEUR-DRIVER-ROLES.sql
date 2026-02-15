-- ============================================
-- AJOUT DES RÔLES 'chauffeur' ET 'driver' À organization_members
-- ============================================
-- Ce script permet d'ajouter les rôles 'chauffeur' et 'driver' à la contrainte
-- de la table organization_members pour le module Planning & Dispatch

-- 1. Supprimer l'ancienne contrainte
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND constraint_name = 'organization_members_role_check'
      AND table_name = 'organization_members'
  ) THEN
    ALTER TABLE organization_members DROP CONSTRAINT organization_members_role_check;
  END IF;
END $$;

-- 2. Recréer la contrainte avec les nouveaux rôles
ALTER TABLE organization_members
ADD CONSTRAINT organization_members_role_check
CHECK (role IN ('creator', 'admin', 'member', 'chauffeur', 'driver'));

-- 3. Commentaire
COMMENT ON COLUMN organization_members.role IS 'Rôle dans l''organisation: creator, admin, member, chauffeur, ou driver (pour le module Planning)';

-- 4. Vérification
SELECT 'Contrainte mise à jour avec succès ! Les rôles "chauffeur" et "driver" sont maintenant acceptés.' AS message;
