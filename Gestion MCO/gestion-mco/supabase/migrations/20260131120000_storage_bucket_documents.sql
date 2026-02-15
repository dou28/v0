-- Bucket "documents" pour les factures d'interventions (Supabase Storage = stockage principal)
-- Sans ce bucket, les factures ne peuvent pas être enregistrées.

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Politiques RLS : utilisateurs authentifiés peuvent uploader et lire dans "documents"
DROP POLICY IF EXISTS "documents_upload_authenticated" ON storage.objects;
CREATE POLICY "documents_upload_authenticated"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

DROP POLICY IF EXISTS "documents_select_authenticated" ON storage.objects;
CREATE POLICY "documents_select_authenticated"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

DROP POLICY IF EXISTS "documents_update_authenticated" ON storage.objects;
CREATE POLICY "documents_update_authenticated"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'documents')
WITH CHECK (bucket_id = 'documents');
