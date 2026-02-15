-- ============================================================================
-- AJOUT DE LA COLONNE THEME À user_profiles
-- ============================================================================
-- Ce script ajoute la colonne theme pour sauvegarder la préférence de thème
-- par utilisateur
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🎨 AJOUT DE LA COLONNE THEME';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Ajouter la colonne theme si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'user_profiles' 
    AND column_name = 'theme'
  ) THEN
    ALTER TABLE public.user_profiles 
    ADD COLUMN theme TEXT CHECK (theme IN ('light', 'dark', 'system')) DEFAULT 'system';
    
    RAISE NOTICE '✅ Colonne theme ajoutée avec succès';
  ELSE
    RAISE NOTICE 'ℹ️  La colonne theme existe déjà';
  END IF;
END $$;

-- Vérification
DO $$
DECLARE
  column_exists BOOLEAN;
  column_type TEXT;
BEGIN
  SELECT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'user_profiles' 
    AND column_name = 'theme'
  ) INTO column_exists;
  
  IF column_exists THEN
    SELECT data_type INTO column_type
    FROM information_schema.columns 
    WHERE table_name = 'user_profiles' 
    AND column_name = 'theme';
    
    RAISE NOTICE '';
    RAISE NOTICE '════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ VÉRIFICATION FINALE';
    RAISE NOTICE '════════════════════════════════════════════════════════';
    RAISE NOTICE '';
    RAISE NOTICE '📊 COLONNE THEME :';
    RAISE NOTICE '   • Existe : ✅ OUI';
    RAISE NOTICE '   • Type : %', column_type;
    RAISE NOTICE '   • Valeurs autorisées : light, dark, system';
    RAISE NOTICE '   • Valeur par défaut : system';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 PROCHAINE ÉTAPE :';
    RAISE NOTICE '   Rechargez votre application pour utiliser le sélecteur de thème !';
  ELSE
    RAISE WARNING '❌ La colonne theme n''a pas été créée';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
