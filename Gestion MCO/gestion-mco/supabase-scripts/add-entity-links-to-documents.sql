-- ============================================================================
-- Script: Ajout des colonnes entity_type et entity_id à la table documents
-- Date: 21 janvier 2026
-- Description: Permet de lier les documents aux interventions, véhicules, chauffeurs
-- ============================================================================

-- Ajouter les colonnes entity_type et entity_id si elles n'existent pas
DO $$ 
BEGIN
  -- Ajouter entity_type
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'documents' 
    AND column_name = 'entity_type'
  ) THEN
    ALTER TABLE public.documents 
    ADD COLUMN entity_type TEXT;
    
    COMMENT ON COLUMN public.documents.entity_type IS 'Type d''entité liée: intervention, vehicle, driver, ou null pour documents généraux';
  END IF;

  -- Ajouter entity_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'documents' 
    AND column_name = 'entity_id'
  ) THEN
    ALTER TABLE public.documents 
    ADD COLUMN entity_id UUID;
    
    COMMENT ON COLUMN public.documents.entity_id IS 'ID de l''entité liée (intervention, véhicule, ou chauffeur)';
  END IF;
END $$;

-- Créer des index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_documents_entity_type 
ON public.documents(entity_type) 
WHERE entity_type IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documents_entity_id 
ON public.documents(entity_id) 
WHERE entity_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documents_entity 
ON public.documents(entity_type, entity_id) 
WHERE entity_type IS NOT NULL AND entity_id IS NOT NULL;

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Colonnes entity_type et entity_id ajoutées avec succès à la table documents';
  RAISE NOTICE '   - entity_type: Type d''entité (intervention, vehicle, driver)';
  RAISE NOTICE '   - entity_id: ID de l''entité liée';
  RAISE NOTICE '   - Index créés pour optimiser les requêtes';
END $$;
