-- =============================================
-- Script: Création de la table drive_documents
-- Description: Table pour stocker les fichiers Google Drive liés aux comptes utilisateurs
-- Date: 2026-01-12
-- =============================================

-- Créer la table drive_documents
CREATE TABLE IF NOT EXISTS public.drive_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_link TEXT NOT NULL,
  mime_type TEXT,
  file_size BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Créer un index sur user_id pour accélérer les requêtes
CREATE INDEX IF NOT EXISTS idx_drive_documents_user_id 
ON public.drive_documents(user_id);

-- Créer un index unique sur la combinaison user_id + file_id
-- pour éviter qu'un utilisateur lie le même fichier plusieurs fois
CREATE UNIQUE INDEX IF NOT EXISTS idx_drive_documents_user_file 
ON public.drive_documents(user_id, file_id);

-- Activer Row Level Security (RLS)
ALTER TABLE public.drive_documents ENABLE ROW LEVEL SECURITY;

-- Politique: Les utilisateurs ne peuvent voir que leurs propres documents
CREATE POLICY "Users can view their own drive documents"
ON public.drive_documents
FOR SELECT
USING (auth.uid() = user_id);

-- Politique: Les utilisateurs peuvent insérer leurs propres documents
CREATE POLICY "Users can insert their own drive documents"
ON public.drive_documents
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Politique: Les utilisateurs peuvent mettre à jour leurs propres documents
CREATE POLICY "Users can update their own drive documents"
ON public.drive_documents
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Politique: Les utilisateurs peuvent supprimer leurs propres documents
CREATE POLICY "Users can delete their own drive documents"
ON public.drive_documents
FOR DELETE
USING (auth.uid() = user_id);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_drive_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at automatiquement
DROP TRIGGER IF EXISTS trigger_update_drive_documents_updated_at ON public.drive_documents;
CREATE TRIGGER trigger_update_drive_documents_updated_at
BEFORE UPDATE ON public.drive_documents
FOR EACH ROW
EXECUTE FUNCTION update_drive_documents_updated_at();

-- Commenter la table et les colonnes
COMMENT ON TABLE public.drive_documents IS 'Stocke les fichiers Google Drive liés aux comptes utilisateurs';
COMMENT ON COLUMN public.drive_documents.id IS 'Identifiant unique du document';
COMMENT ON COLUMN public.drive_documents.user_id IS 'ID de l''utilisateur propriétaire';
COMMENT ON COLUMN public.drive_documents.file_id IS 'ID du fichier dans Google Drive';
COMMENT ON COLUMN public.drive_documents.file_name IS 'Nom du fichier';
COMMENT ON COLUMN public.drive_documents.file_link IS 'Lien vers le fichier (webViewLink ou webContentLink)';
COMMENT ON COLUMN public.drive_documents.mime_type IS 'Type MIME du fichier';
COMMENT ON COLUMN public.drive_documents.file_size IS 'Taille du fichier en octets';
COMMENT ON COLUMN public.drive_documents.created_at IS 'Date de création de l''entrée';
COMMENT ON COLUMN public.drive_documents.updated_at IS 'Date de dernière modification';

-- =============================================
-- Instructions d'utilisation
-- =============================================
-- 1. Copiez ce script dans l'éditeur SQL de Supabase
-- 2. Exécutez le script
-- 3. Vérifiez la création avec: SELECT * FROM drive_documents;
-- =============================================
