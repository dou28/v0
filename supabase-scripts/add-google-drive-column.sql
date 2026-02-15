-- ============================================================================
-- Script: Ajout du support Google Drive pour les documents
-- Date: 9 janvier 2026
-- Description: Ajoute une colonne pour stocker les URLs de dossiers Google Drive
-- ============================================================================

-- Ajouter la colonne google_drive_url à la table documents
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS google_drive_url TEXT;

-- Ajouter un commentaire pour documenter la colonne
COMMENT ON COLUMN public.documents.google_drive_url IS 'URL du dossier Google Drive associé au document (optionnel)';

-- Créer un index pour optimiser les requêtes sur les documents avec Google Drive
CREATE INDEX IF NOT EXISTS idx_documents_google_drive 
ON public.documents(google_drive_url) 
WHERE google_drive_url IS NOT NULL;

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Colonne google_drive_url ajoutée avec succès à la table documents';
END $$;
