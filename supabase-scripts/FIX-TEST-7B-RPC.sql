-- ============================================================================
-- FONCTION RPC - Correction Test 7b (Modification Véhicule)
-- ============================================================================
-- Cette fonction RPC exécute le correctif pour le test 7b
-- ============================================================================

CREATE OR REPLACE FUNCTION fix_test_7b_vehicle_update()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  -- 1. Ajouter la colonne 'couleur' si elle n'existe pas
  ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS couleur TEXT;

  -- 2. Supprimer les anciennes politiques permissives
  DROP POLICY IF EXISTS "Access vehicles" ON vehicles;
  DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;
  DROP POLICY IF EXISTS "Users can view vehicles" ON vehicles;
  DROP POLICY IF EXISTS "Users can update vehicles" ON vehicles;
  DROP POLICY IF EXISTS "Users can insert vehicles" ON vehicles;
  DROP POLICY IF EXISTS "Users can delete vehicles" ON vehicles;

  -- 3. Créer des politiques RLS correctes pour vehicles
  CREATE POLICY IF NOT EXISTS "Users can view vehicles in their organizations"
    ON vehicles FOR SELECT
    USING (
      organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
      )
    );

  CREATE POLICY IF NOT EXISTS "Members can insert vehicles in their organizations"
    ON vehicles FOR INSERT
    WITH CHECK (
      organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
      )
    );

  CREATE POLICY IF NOT EXISTS "Members can update vehicles in their organizations"
    ON vehicles FOR UPDATE
    USING (
      organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
      )
    );

  CREATE POLICY IF NOT EXISTS "Admins can delete vehicles in their organizations"
    ON vehicles FOR DELETE
    USING (
      organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
          AND role IN ('admin', 'creator')
      )
    );

  -- Retourner le résultat
  RETURN json_build_object(
    'success', true,
    'message', 'Correction Test 7b appliquée avec succès',
    'changes', json_build_object(
      'column_added', 'couleur',
      'policies_created', 4,
      'policies_removed', 2
    )
  );
END;
$$;

-- Exécuter la fonction
SELECT fix_test_7b_vehicle_update();
