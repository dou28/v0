-- =====================================================
-- CORRECTION RLS POUR CRÉATION D'ORGANISATIONS
-- Permet aux utilisateurs authentifiés de créer des organisations
-- et de s'ajouter automatiquement comme membres
-- =====================================================

-- 1. Vérifier et corriger la politique INSERT sur organizations
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
CREATE POLICY "Authenticated users can create organizations"
  ON organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL 
    AND created_by = auth.uid()
  );

-- 2. Vérifier et corriger la politique INSERT sur organization_members
-- Les utilisateurs doivent pouvoir s'ajouter comme membres lors de la création
DROP POLICY IF EXISTS "Users can add themselves as members" ON organization_members;
CREATE POLICY "Users can add themselves as members"
  ON organization_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      -- Soit l'organisation vient d'être créée par cet utilisateur
      EXISTS (
        SELECT 1 FROM organizations
        WHERE id = organization_id
        AND created_by = auth.uid()
      )
      -- Soit l'utilisateur est déjà admin/creator d'une organisation et ajoute quelqu'un
      OR EXISTS (
        SELECT 1 FROM organization_members om
        WHERE om.organization_id = organization_members.organization_id
        AND om.user_id = auth.uid()
        AND om.role IN ('admin', 'creator')
      )
    )
  );

-- 3. Vérifier que le trigger existe pour ajouter automatiquement le créateur
CREATE OR REPLACE FUNCTION create_organization_creator()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO organization_members (organization_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'creator')
  ON CONFLICT (organization_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Recréer le trigger si nécessaire
DROP TRIGGER IF EXISTS on_organization_created ON organizations;
CREATE TRIGGER on_organization_created
  AFTER INSERT ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION create_organization_creator();

-- 5. Vérifier les politiques SELECT pour que les utilisateurs voient leurs organisations
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
CREATE POLICY "Users can view their organizations"
  ON organizations
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- 6. Vérifier les politiques SELECT pour organization_members
DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
CREATE POLICY "Users can view members of their organizations"
  ON organization_members
  FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

COMMENT ON POLICY "Authenticated users can create organizations" ON organizations IS 
  'Permet à tout utilisateur authentifié de créer une organisation';
COMMENT ON POLICY "Users can add themselves as members" ON organization_members IS 
  'Permet aux utilisateurs de s''ajouter comme membres lors de la création d''une organisation';
