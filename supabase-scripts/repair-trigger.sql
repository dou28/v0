-- Réparation du Trigger de création d'organisation
-- Ce script va s'assurer que le créateur est bien ajouté comme membre

-- 1. S'assurer que la fonction existe
CREATE OR REPLACE FUNCTION public.create_organization_creator()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Vérifier si le membre existe déjà pour éviter les erreurs de duplication
  IF NOT EXISTS (
      SELECT 1 FROM public.organization_members 
      WHERE organization_id = NEW.id AND user_id = NEW.created_by
  ) THEN
      INSERT INTO public.organization_members (organization_id, user_id, role)
      VALUES (NEW.id, NEW.created_by, 'creator');
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Recréer le trigger pour être sûr qu'il est actif
DROP TRIGGER IF EXISTS on_organization_created ON public.organizations;

CREATE TRIGGER on_organization_created
  AFTER INSERT ON public.organizations
  FOR EACH ROW
  WHEN (NEW.created_by IS NOT NULL)
  EXECUTE FUNCTION public.create_organization_creator();

-- 3. Rétroactif : Réparer les organisations orphelines (créées mais sans membre)
-- Insère le créateur comme membre 'creator' pour toutes les orgs où il manque
INSERT INTO public.organization_members (organization_id, user_id, role)
SELECT o.id, o.created_by, 'creator'
FROM public.organizations o
WHERE o.created_by IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM public.organization_members om 
    WHERE om.organization_id = o.id AND om.user_id = o.created_by
);
