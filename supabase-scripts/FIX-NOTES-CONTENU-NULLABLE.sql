-- ============================================================================
-- CORRECTION : COLONNE CONTENU NOT NULL
-- ============================================================================
-- La colonne 'contenu' est NOT NULL mais l'application n'envoie pas cette valeur
-- On va soit la rendre nullable, soit la supprimer si elle n'est plus utilisée
-- ============================================================================

-- Option 1 : Rendre la colonne contenu nullable
DO $$
BEGIN
  -- Vérifier si la colonne contenu existe et est NOT NULL
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' 
      AND table_name = 'notes' 
      AND column_name = 'contenu'
      AND is_nullable = 'NO'
  ) THEN
    -- Rendre la colonne nullable
    ALTER TABLE notes ALTER COLUMN contenu DROP NOT NULL;
    RAISE NOTICE '✅ Colonne contenu rendue nullable';
  ELSE
    RAISE NOTICE 'ℹ️ Colonne contenu n''existe pas ou est déjà nullable';
  END IF;
END $$;

-- Option 2 : Si vous n'utilisez plus 'contenu', vous pouvez la supprimer
-- (Décommentez les lignes suivantes si vous voulez supprimer la colonne)
/*
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'contenu'
  ) THEN
    ALTER TABLE notes DROP COLUMN contenu;
    RAISE NOTICE '✅ Colonne contenu supprimée';
  END IF;
END $$;
*/

-- Vérifier la structure finale
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notes'
  AND column_name IN ('contenu', 'title', 'description')
ORDER BY column_name;

-- ✅ TERMINÉ
-- La colonne contenu est maintenant nullable
-- Vous pouvez maintenant créer des notes sans erreur
