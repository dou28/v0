-- ============================================================================
-- Script: Ajout du support Google Drive Storage pour les documents
-- Date: 9 janvier 2026
-- Description: Ajoute les colonnes nécessaires pour stocker les documents sur Google Drive
-- ============================================================================

-- Ajouter les colonnes Google Drive à la table documents
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS google_drive_file_id TEXT;

ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS google_drive_folder_id TEXT;

ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS storage_provider TEXT DEFAULT 'r2' CHECK (storage_provider IN ('r2', 'google_drive', 'local'));

-- Commentaires pour documenter les colonnes
COMMENT ON COLUMN public.documents.google_drive_file_id IS 'ID du fichier dans Google Drive (si storage_provider = google_drive)';
COMMENT ON COLUMN public.documents.google_drive_folder_id IS 'ID du dossier Google Drive parent';
COMMENT ON COLUMN public.documents.storage_provider IS 'Fournisseur de stockage: r2 (Cloudflare), google_drive, ou local';

-- Créer des index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_documents_google_drive_file 
ON public.documents(google_drive_file_id) 
WHERE google_drive_file_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_documents_storage_provider 
ON public.documents(storage_provider);

-- Afficher un message de confirmation
DO $$
BEGIN
  RAISE NOTICE '✅ Colonnes Google Drive ajoutées avec succès à la table documents';
  RAISE NOTICE '   - google_drive_file_id: ID du fichier sur Google Drive';
  RAISE NOTICE '   - google_drive_folder_id: ID du dossier parent';
  RAISE NOTICE '   - storage_provider: Type de stockage (r2, google_drive, local)';
END $$;
