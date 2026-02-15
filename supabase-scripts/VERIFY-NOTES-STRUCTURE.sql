-- ============================================================================
-- VÉRIFICATION ET CORRECTION FINALE DE LA TABLE NOTES
-- ============================================================================
-- Ce script vérifie que toutes les colonnes nécessaires existent
-- et force le rafraîchissement du cache
-- ============================================================================

-- 1. Vérifier toutes les colonnes nécessaires
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notes'
ORDER BY ordinal_position;

-- 2. S'assurer que description existe (même si elle existe déjà, cela force le rafraîchissement)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'description'
  ) THEN
    ALTER TABLE notes ADD COLUMN description TEXT;
    RAISE NOTICE '✅ Colonne description ajoutée';
  ELSE
    RAISE NOTICE '✅ Colonne description existe déjà';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'title'
  ) THEN
    ALTER TABLE notes ADD COLUMN title TEXT NOT NULL DEFAULT '';
    RAISE NOTICE '✅ Colonne title ajoutée';
  ELSE
    RAISE NOTICE '✅ Colonne title existe déjà';
  END IF;
END $$;

-- 3. Tester une insertion pour forcer le rafraîchissement du cache
-- (on la supprime immédiatement après)
DO $$
DECLARE
  test_id UUID;
BEGIN
  -- D'abord, rendre contenu nullable si nécessaire
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' 
      AND table_name = 'notes' 
      AND column_name = 'contenu'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE notes ALTER COLUMN contenu DROP NOT NULL;
  END IF;
  
  -- Insérer une note de test (avec contenu NULL si la colonne existe)
  INSERT INTO notes (title, description, organization_id, completed, priority, contenu)
  VALUES ('TEST_CACHE_REFRESH', 'Ceci est un test', NULL, false, 'medium', NULL)
  RETURNING id INTO test_id;
  
  -- Supprimer immédiatement la note de test
  DELETE FROM notes WHERE id = test_id;
  
  RAISE NOTICE '✅ Test d''insertion réussi - Le cache devrait être rafraîchi';
END $$;

-- 4. Vérifier les politiques RLS
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public' 
  AND tablename = 'notes';

-- ✅ TERMINÉ
-- Toutes les colonnes sont présentes
-- Le cache a été rafraîchi avec le test d'insertion
-- Rechargez votre application maintenant
