-- ============================================================================
-- SETUP COMPLET : SYSTÈME CHATBOT DE FLOTTE (SmartAssistant)
-- ============================================================================
-- Ce script crée toutes les tables et colonnes nécessaires pour le chatbot
-- Exécutez ce script dans l'éditeur SQL de Supabase
-- ============================================================================

-- ============================================================================
-- 1. CRÉATION TABLE private_mobile_notes
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.private_mobile_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index sur user_id
CREATE INDEX IF NOT EXISTS idx_private_mobile_notes_user_id 
ON public.private_mobile_notes(user_id);

-- Index sur created_at
CREATE INDEX IF NOT EXISTS idx_private_mobile_notes_created_at 
ON public.private_mobile_notes(created_at DESC);

-- Activer RLS
ALTER TABLE public.private_mobile_notes ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Users can view their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.private_mobile_notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.private_mobile_notes;

-- Politique SELECT
CREATE POLICY "Users can view their own notes"
  ON public.private_mobile_notes
  FOR SELECT
  USING (user_id = auth.uid());

-- Politique INSERT
CREATE POLICY "Users can insert their own notes"
  ON public.private_mobile_notes
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Politique UPDATE
CREATE POLICY "Users can update their own notes"
  ON public.private_mobile_notes
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Politique DELETE
CREATE POLICY "Users can delete their own notes"
  ON public.private_mobile_notes
  FOR DELETE
  USING (user_id = auth.uid());

-- ============================================================================
-- 2. AJOUT COLONNES TECHNIQUES À vehicles
-- ============================================================================

-- Ajouter plate_number (indexé)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'plate_number'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN plate_number TEXT;
    CREATE INDEX IF NOT EXISTS idx_vehicles_plate_number ON vehicles(plate_number);
    UPDATE vehicles SET plate_number = immatriculation WHERE plate_number IS NULL AND immatriculation IS NOT NULL;
  END IF;
END $$;

-- Ajouter oil_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'oil_type'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN oil_type TEXT;
    UPDATE vehicles SET oil_type = "engineOilType" WHERE oil_type IS NULL AND "engineOilType" IS NOT NULL;
  END IF;
END $$;

-- Ajouter coolant_type
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'coolant_type'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN coolant_type TEXT;
  END IF;
END $$;

-- Ajouter tire_specs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'tire_specs'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN tire_specs TEXT;
    UPDATE vehicles 
    SET tire_specs = CONCAT(
      COALESCE("frontTireSize", ''), 
      CASE WHEN "frontTireSize" IS NOT NULL AND "rearTireSize" IS NOT NULL THEN ' / ' ELSE '' END,
      COALESCE("rearTireSize", '')
    )
    WHERE tire_specs IS NULL AND ("frontTireSize" IS NOT NULL OR "rearTireSize" IS NOT NULL);
  END IF;
END $$;

-- Ajouter technical_json (JSONB)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'technical_json'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN technical_json JSONB DEFAULT '{}'::jsonb;
    CREATE INDEX IF NOT EXISTS idx_vehicles_technical_json ON vehicles USING GIN (technical_json);
  END IF;
END $$;

-- Trigger pour synchroniser plate_number avec immatriculation
CREATE OR REPLACE FUNCTION sync_plate_number_from_immatriculation()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.immatriculation IS NOT NULL AND (NEW.plate_number IS NULL OR NEW.plate_number != NEW.immatriculation) THEN
    NEW.plate_number := NEW.immatriculation;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_plate_number ON vehicles;
CREATE TRIGGER trigger_sync_plate_number
  BEFORE INSERT OR UPDATE ON vehicles
  FOR EACH ROW
  EXECUTE FUNCTION sync_plate_number_from_immatriculation();

-- ============================================================================
-- 3. FONCTION DE NETTOYAGE DES NOTES DE TEST
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_test_mobile_notes()
RETURNS TABLE(deleted_count INTEGER) AS $$
DECLARE
  deleted_rows INTEGER;
BEGIN
  DELETE FROM public.private_mobile_notes
  WHERE content ILIKE '%TEST_PLAYWRIGHT_%'
     OR content ILIKE '%TEST_TEMP_%'
     OR content ILIKE '%TEST_%';
  
  GET DIAGNOSTICS deleted_rows = ROW_COUNT;
  RETURN QUERY SELECT deleted_rows;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 4. VÉRIFICATION FINALE
-- ============================================================================

-- Vérifier private_mobile_notes
SELECT 
  'private_mobile_notes' as table_name,
  COUNT(*) as row_count
FROM public.private_mobile_notes;

-- Vérifier les colonnes ajoutées à vehicles
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name IN ('plate_number', 'oil_type', 'coolant_type', 'tire_specs', 'technical_json')
ORDER BY column_name;

-- ============================================================================
-- FIN DU SCRIPT
-- ============================================================================
-- ✅ Toutes les tables et colonnes ont été créées
-- ✅ Les politiques RLS sont en place
-- ✅ Les index sont créés pour les performances
-- ============================================================================
