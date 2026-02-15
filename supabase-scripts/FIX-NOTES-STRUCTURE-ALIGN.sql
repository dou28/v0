-- ============================================================================
-- ALIGNEMENT DE LA STRUCTURE DE LA TABLE NOTES
-- ============================================================================
-- La table notes a des colonnes 'contenu' et 'date' qui ne sont pas utilisées
-- par l'application. On s'assure que toutes les colonnes nécessaires existent.
-- ============================================================================

-- Vérifier et ajouter les colonnes manquantes
DO $$
BEGIN
  -- title (doit exister, mais on vérifie)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'title'
  ) THEN
    ALTER TABLE notes ADD COLUMN title TEXT NOT NULL DEFAULT '';
    RAISE NOTICE 'Colonne title ajoutée';
  END IF;

  -- description (doit exister maintenant, mais on vérifie)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'description'
  ) THEN
    ALTER TABLE notes ADD COLUMN description TEXT;
    RAISE NOTICE 'Colonne description ajoutée';
  END IF;

  -- S'assurer que title n'est pas NULL pour les nouvelles notes
  -- On ne peut pas modifier une colonne NOT NULL si elle contient des NULL
  -- Donc on met à jour les valeurs NULL existantes
  UPDATE notes SET title = COALESCE(title, contenu, 'Sans titre') WHERE title IS NULL OR title = '';
  
  -- Si description est NULL mais contenu existe, copier contenu dans description
  UPDATE notes SET description = contenu WHERE description IS NULL AND contenu IS NOT NULL;
END $$;

-- Vérifier la structure finale
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notes'
ORDER BY 
  CASE column_name
    WHEN 'id' THEN 1
    WHEN 'title' THEN 2
    WHEN 'description' THEN 3
    WHEN 'completed' THEN 4
    WHEN 'priority' THEN 5
    WHEN 'organization_id' THEN 6
    ELSE 99
  END,
  ordinal_position;

-- ✅ TERMINÉ
-- La table notes a maintenant toutes les colonnes nécessaires
-- title et description sont présentes et utilisables
