-- ============================================
-- AJOUTER LE TYPE "planning" À LA TABLE organizations (VERSION ROBUSTE)
-- ============================================
-- Ce script gère les cas où des données existantes pourraient violer la contrainte

-- 1. Vérifier les types existants dans la table
DO $$
DECLARE
  invalid_count INTEGER;
BEGIN
  -- Compter les types qui ne sont pas dans la liste autorisée
  SELECT COUNT(DISTINCT type)
  INTO invalid_count
  FROM organizations
  WHERE type NOT IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning');
  
  -- Si des types invalides existent, les convertir en 'entreprise' par défaut
  IF invalid_count > 0 THEN
    RAISE NOTICE 'Types invalides trouvés: % lignes à corriger', invalid_count;
    UPDATE organizations
    SET type = 'entreprise'
    WHERE type NOT IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning');
    RAISE NOTICE 'Types invalides convertis en "entreprise"';
  ELSE
    RAISE NOTICE 'Aucun type invalide trouvé';
  END IF;
END $$;

-- 2. Supprimer l'ancienne contrainte CHECK si elle existe
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'organizations_type_check' 
    AND conrelid = 'organizations'::regclass
  ) THEN
    ALTER TABLE organizations DROP CONSTRAINT organizations_type_check;
    RAISE NOTICE 'Ancienne contrainte CHECK supprimée';
  END IF;
END $$;

-- 3. Ajouter la nouvelle contrainte CHECK avec "planning"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning'));

-- 4. Vérifier que la contrainte a été appliquée
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'organizations_type_check' 
    AND conrelid = 'organizations'::regclass
  ) THEN
    RAISE NOTICE '✅ Contrainte CHECK mise à jour avec succès';
  ELSE
    RAISE WARNING '⚠️ La contrainte CHECK n''a pas pu être créée';
  END IF;
END $$;

-- 5. Afficher les types d'organisations actuels
SELECT 
  type,
  COUNT(*) as count
FROM organizations
GROUP BY type
ORDER BY type;

-- ============================================
-- COMMENTAIRE
-- ============================================
COMMENT ON COLUMN organizations.type IS 'Type d''organisation: fleet, multi-management, mechanic, budget, taxi-fleet, entreprise, planning';
