-- ============================================
-- SCRIPT SQL POUR CRÉER LES COLONNES description ET status
-- ============================================
-- PROBLÈME IDENTIFIÉ :
-- Le code SELECT demande : description, status
-- Mais la base de données a : descriptif, statut
-- Les triggers synchronisent description → descriptif et status → statut
-- MAIS si description/status n'existent PAS comme colonnes physiques,
-- le SELECT va échouer avec une erreur 406
-- ============================================
-- SOLUTION : Créer les colonnes description et status comme colonnes physiques
-- Les triggers continueront à synchroniser avec descriptif/statut
-- ============================================

-- Créer la colonne description si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'description'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN description TEXT;
    
    -- Synchroniser les données existantes depuis descriptif
    UPDATE public.interventions 
    SET description = descriptif 
    WHERE description IS NULL AND descriptif IS NOT NULL;
    
    RAISE NOTICE 'Colonne description créée et synchronisée depuis descriptif';
  ELSE
    RAISE NOTICE 'Colonne description existe déjà';
  END IF;
END $$;

-- Créer la colonne status si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'status'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN status TEXT DEFAULT 'scheduled';
    
    -- Synchroniser les données existantes depuis statut
    UPDATE public.interventions 
    SET status = statut 
    WHERE status IS NULL AND statut IS NOT NULL;
    
    RAISE NOTICE 'Colonne status créée et synchronisée depuis statut';
  ELSE
    RAISE NOTICE 'Colonne status existe déjà';
  END IF;
END $$;

-- Vérifier que les colonnes existent maintenant
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('description', 'status', 'descriptif', 'statut')
ORDER BY column_name;

-- Rafraîchir le schéma Supabase
NOTIFY pgrst, 'reload schema';

-- ============================================
-- EXPLICATION
-- ============================================
-- Maintenant, la base de données a :
-- - description (nullable) : utilisée par le code SELECT
-- - descriptif (NOT NULL) : colonne principale, remplie par les triggers
-- - status (nullable) : utilisée par le code SELECT
-- - statut (NOT NULL) : colonne principale, remplie par les triggers
--
-- Les triggers synchronisent dans les deux sens :
-- - INSERT/UPDATE description → met à jour descriptif
-- - INSERT/UPDATE status → met à jour statut
--
-- Le SELECT peut maintenant utiliser description et status
-- sans erreur 406
-- ============================================
