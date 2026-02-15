-- Script SQL pour créer la table de test debug_connection
-- Vérifie la connexion à Supabase et crée une table de test

-- 1. Vérifier la connexion (test simple)
SELECT 
  'Connexion Supabase OK' as status,
  current_database() as database,
  current_user as user,
  version() as postgres_version;

-- 2. Créer la table debug_connection si elle n'existe pas
CREATE TABLE IF NOT EXISTS debug_connection (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  status TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Activer RLS (Row Level Security) pour la table
ALTER TABLE debug_connection ENABLE ROW LEVEL SECURITY;

-- 4. Créer une politique RLS permissive pour les tests (tous les utilisateurs authentifiés peuvent lire/écrire)
CREATE POLICY "Allow authenticated users to manage debug_connection"
  ON debug_connection
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 5. Insérer une ligne de test
INSERT INTO debug_connection (status)
VALUES ('Table créée avec succès - Connexion Supabase OK')
ON CONFLICT DO NOTHING;

-- 6. Vérifier que la table existe et contient des données
SELECT 
  'Table debug_connection créée' as result,
  COUNT(*) as row_count
FROM debug_connection;

-- 7. Afficher la structure de la table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'debug_connection'
ORDER BY ordinal_position;
