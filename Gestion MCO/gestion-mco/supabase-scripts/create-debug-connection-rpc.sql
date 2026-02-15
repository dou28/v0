-- Fonction RPC pour créer la table debug_connection
-- Utilise SECURITY DEFINER pour contourner RLS et créer la table

CREATE OR REPLACE FUNCTION create_debug_connection_table()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  table_exists BOOLEAN;
  result JSON;
BEGIN
  -- Vérifier si la table existe
  SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'debug_connection'
  ) INTO table_exists;

  IF table_exists THEN
    -- La table existe déjà, insérer une ligne de test
    INSERT INTO debug_connection (status)
    VALUES ('Connexion vérifiée via fonction RPC - ' || now()::text)
    ON CONFLICT DO NOTHING;
    
    RETURN json_build_object(
      'success', true,
      'message', 'Table debug_connection existe déjà',
      'action', 'Ligne de test insérée',
      'table_exists', true
    );
  ELSE
    -- Créer la table
    CREATE TABLE debug_connection (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      status TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
    );

    -- Activer RLS
    ALTER TABLE debug_connection ENABLE ROW LEVEL SECURITY;

    -- Créer une politique RLS permissive pour les tests
    CREATE POLICY "Allow authenticated users to manage debug_connection"
      ON debug_connection
      FOR ALL
      USING (auth.role() = 'authenticated')
      WITH CHECK (auth.role() = 'authenticated');

    -- Insérer une ligne de test
    INSERT INTO debug_connection (status)
    VALUES ('Table créée via fonction RPC - Connexion Supabase OK');

    RETURN json_build_object(
      'success', true,
      'message', 'Table debug_connection créée avec succès',
      'action', 'Table créée et ligne de test insérée',
      'table_exists', false,
      'table_created', true
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM,
    'sqlstate', SQLSTATE
  );
END;
$$;

-- Exécuter la fonction immédiatement
SELECT create_debug_connection_table();

-- Vérifier que la table existe
SELECT 
  'Table debug_connection' as table_name,
  COUNT(*) as row_count
FROM debug_connection;
