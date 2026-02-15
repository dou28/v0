-- Permettre au créateur de lire l'organisation qu'il vient de créer (pour récupérer l'id après insert)
-- Sans cela, le .select() après insert renvoie null (RLS) et organization_id est null à l'ajout du membre.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'organizations') THEN
    DROP POLICY IF EXISTS "Creators can view organization they created" ON public.organizations;
    CREATE POLICY "Creators can view organization they created" ON public.organizations
      FOR SELECT
      USING (created_by = auth.uid());
  END IF;
END $$;

-- S'assurer que organization_members accepte l'upsert (contrainte unique pour onConflict)
-- Si la table utilise (user_id, organization_id) comme unique, l'upsert avec onConflict 'organization_id,user_id' doit correspondre.
-- Pas de changement de schéma ici, uniquement la politique organizations pour le select après insert.
