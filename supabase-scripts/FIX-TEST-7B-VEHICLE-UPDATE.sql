-- ============================================================================
-- CORRECTION TEST 7B - Modification Véhicule
-- ============================================================================
-- Ce script corrige l'erreur de modification véhicule (Test 7b)
-- Problèmes corrigés :
-- 1. Ajoute la colonne 'couleur' si elle n'existe pas
-- 2. Vérifie/corrige les politiques RLS pour UPDATE sur vehicles
-- ============================================================================

-- 1. Ajouter la colonne 'couleur' si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS couleur TEXT;

COMMENT ON COLUMN vehicles.couleur IS 'Couleur du véhicule (ex: Noir, Blanc, Gris, Bleu)';

-- 2. Vérifier les politiques RLS existantes pour vehicles
DO $$
DECLARE
  has_update_policy BOOLEAN;
  has_select_policy BOOLEAN;
  has_insert_policy BOOLEAN;
  has_delete_policy BOOLEAN;
BEGIN
  -- Vérifier si une politique UPDATE existe
  SELECT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'vehicles' 
      AND policyname LIKE '%update%'
  ) INTO has_update_policy;
  
  -- Vérifier si une politique SELECT existe
  SELECT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'vehicles' 
      AND policyname LIKE '%select%'
  ) INTO has_select_policy;
  
  -- Vérifier si une politique INSERT existe
  SELECT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'vehicles' 
      AND policyname LIKE '%insert%'
  ) INTO has_insert_policy;
  
  -- Vérifier si une politique DELETE existe
  SELECT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'vehicles' 
      AND policyname LIKE '%delete%'
  ) INTO has_delete_policy;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION DES POLITIQUES RLS POUR vehicles';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📋 État actuel:';
  RAISE NOTICE '   - Politique SELECT: %', CASE WHEN has_select_policy THEN '✅ Existe' ELSE '❌ Manquante' END;
  RAISE NOTICE '   - Politique INSERT: %', CASE WHEN has_insert_policy THEN '✅ Existe' ELSE '❌ Manquante' END;
  RAISE NOTICE '   - Politique UPDATE: %', CASE WHEN has_update_policy THEN '✅ Existe' ELSE '❌ Manquante' END;
  RAISE NOTICE '   - Politique DELETE: %', CASE WHEN has_delete_policy THEN '✅ Existe' ELSE '❌ Manquante' END;
END $$;

-- 3. Supprimer les anciennes politiques permissives (si elles existent)
DROP POLICY IF EXISTS "Access vehicles" ON vehicles;
DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;
DROP POLICY IF EXISTS "Users can view vehicles" ON vehicles;
DROP POLICY IF EXISTS "Users can update vehicles" ON vehicles;
DROP POLICY IF EXISTS "Users can insert vehicles" ON vehicles;
DROP POLICY IF EXISTS "Users can delete vehicles" ON vehicles;

-- 4. Créer des politiques RLS correctes pour vehicles
-- Les utilisateurs peuvent voir les véhicules de leurs organisations
CREATE POLICY "Users can view vehicles in their organizations"
  ON vehicles FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Les membres (admin/creator/member) peuvent créer des véhicules dans leurs organisations
CREATE POLICY "Members can insert vehicles in their organizations"
  ON vehicles FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- Les membres (admin/creator/member) peuvent modifier les véhicules de leurs organisations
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

-- Les admins et créateurs peuvent supprimer les véhicules de leurs organisations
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

-- 5. Vérification finale
DO $$
BEGIN
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TEST 7B APPLIQUÉE';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n✅ Colonne ''couleur'' ajoutée/vérifiée';
  RAISE NOTICE '✅ Politiques RLS créées pour vehicles';
  RAISE NOTICE E'\n📋 Politiques créées:';
  RAISE NOTICE '   - Users can view vehicles in their organizations (SELECT)';
  RAISE NOTICE '   - Members can insert vehicles in their organizations (INSERT)';
  RAISE NOTICE '   - Members can update vehicles in their organizations (UPDATE)';
  RAISE NOTICE '   - Admins can delete vehicles in their organizations (DELETE)';
  RAISE NOTICE E'\n💡 Le test 7b devrait maintenant fonctionner correctement.';
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
