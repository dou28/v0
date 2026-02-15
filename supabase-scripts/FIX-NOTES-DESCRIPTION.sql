-- ============================================================================
-- CORRECTION URGENTE : COLONNE DESCRIPTION MANQUANTE
-- ============================================================================
-- Ce script ajoute la colonne 'description' à la table notes
-- C'est la colonne qui cause l'erreur "Could not find the 'description' column"
-- ============================================================================

-- Ajouter la colonne description si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' 
      AND table_name = 'notes' 
      AND column_name = 'description'
  ) THEN
    ALTER TABLE notes ADD COLUMN description TEXT;
    RAISE NOTICE '✅ Colonne description ajoutée à la table notes';
  ELSE
    RAISE NOTICE 'ℹ️ Colonne description existe déjà';
  END IF;
END $$;

-- Vérifier que la colonne existe maintenant
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notes' 
  AND column_name = 'description';

-- ✅ TERMINÉ
-- La colonne description est maintenant présente
-- Attendez 30 secondes à 1 minute pour que le cache Supabase se rafraîchisse
-- Puis rechargez votre application (F5) et essayez de créer une note
