-- ============================================================================
-- CORRECTION TEST 7B - Modification Véhicule (Version Simple)
-- ============================================================================
-- Ce script corrige l'erreur de modification véhicule (Test 7b)
-- ============================================================================

-- 1. Ajouter la colonne 'couleur' si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS couleur TEXT;

-- 2. Supprimer les anciennes politiques permissives
DROP POLICY IF EXISTS "Access vehicles" ON vehicles;
DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;

-- 3. Supprimer les politiques existantes avant de les recréer
DROP POLICY IF EXISTS "Users can view vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Members can insert vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Members can update vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Admins can delete vehicles in their organizations" ON vehicles;

-- 4. Créer des politiques RLS correctes pour vehicles
CREATE POLICY "Users can view vehicles in their organizations"
  ON vehicles FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Members can insert vehicles in their organizations"
  ON vehicles FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Members can update vehicles in their organizations"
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

CREATE POLICY "Admins can delete vehicles in their organizations"
  ON vehicles FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'creator')
    )
  );

