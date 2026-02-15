-- ============================================
-- CORRECTION COMPLÈTE : Type "planning" + Fonctions en double
-- ============================================

-- ============================================
-- ÉTAPE 1 : CORRIGER LES TYPES D'ORGANISATIONS
-- ============================================

-- 1.1 Vérifier et corriger les types invalides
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

-- 1.2 Supprimer l'ancienne contrainte CHECK si elle existe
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

-- 1.3 Ajouter la nouvelle contrainte CHECK avec "planning"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (type IN ('fleet', 'multi-management', 'mechanic', 'budget', 'taxi-fleet', 'entreprise', 'planning'));

-- ============================================
-- ÉTAPE 2 : NETTOYER LES FONCTIONS EN DOUBLE
-- ============================================

-- 2.1 Supprimer toutes les versions de is_organization_member
DROP FUNCTION IF EXISTS is_organization_member(UUID);
DROP FUNCTION IF EXISTS is_organization_member(UUID, UUID);
DROP FUNCTION IF EXISTS is_organization_member(UUID, UUID, UUID);
DROP FUNCTION IF EXISTS public.is_organization_member(UUID);
DROP FUNCTION IF EXISTS public.is_organization_member(UUID, UUID);

-- 2.2 Créer une version unique et standardisée de is_organization_member
CREATE OR REPLACE FUNCTION is_organization_member(
  p_organization_id UUID, 
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM organization_members
    WHERE organization_id = p_organization_id 
      AND user_id = p_user_id
  );
$$;

COMMENT ON FUNCTION is_organization_member IS 'Vérifie si un utilisateur est membre d''une organisation';

-- 2.3 Supprimer toutes les versions de user_organizations et get_user_organizations
DROP FUNCTION IF EXISTS user_organizations(UUID);
DROP FUNCTION IF EXISTS user_organizations();
DROP FUNCTION IF EXISTS get_user_organizations(UUID);
DROP FUNCTION IF EXISTS get_user_organizations();
DROP FUNCTION IF EXISTS public.user_organizations(UUID);
DROP FUNCTION IF EXISTS public.get_user_organizations(UUID);

-- 2.4 Créer une version unique et standardisée
CREATE OR REPLACE FUNCTION get_user_organizations(
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS TABLE (organization_id UUID)
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
STABLE
AS $$
  SELECT organization_id
  FROM organization_members
  WHERE user_id = p_user_id;
$$;

COMMENT ON FUNCTION get_user_organizations IS 'Retourne les IDs des organisations d''un utilisateur';

-- 2.5 Créer un alias user_organizations pour compatibilité
CREATE OR REPLACE FUNCTION user_organizations(
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS TABLE (organization_id UUID)
SECURITY DEFINER
SET search_path = public
LANGUAGE SQL
STABLE
AS $$
  SELECT organization_id
  FROM get_user_organizations(p_user_id);
$$;

COMMENT ON FUNCTION user_organizations IS 'Alias de get_user_organizations pour compatibilité';

-- ============================================
-- ÉTAPE 3 : VÉRIFICATIONS
-- ============================================

-- 3.1 Vérifier que la contrainte a été appliquée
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

-- 3.2 Afficher les types d'organisations actuels
SELECT 
  type,
  COUNT(*) as count
FROM organizations
GROUP BY type
ORDER BY type;

-- 3.3 Lister les fonctions créées
SELECT 
  proname as function_name,
  pg_get_function_arguments(oid) as arguments
FROM pg_proc
WHERE proname IN ('is_organization_member', 'get_user_organizations', 'user_organizations')
  AND pronamespace = 'public'::regnamespace
ORDER BY proname, pg_get_function_arguments(oid);

-- ============================================
-- COMMENTAIRE FINAL
-- ============================================
COMMENT ON COLUMN organizations.type IS 'Type d''organisation: fleet, multi-management, mechanic, budget, taxi-fleet, entreprise, planning';
