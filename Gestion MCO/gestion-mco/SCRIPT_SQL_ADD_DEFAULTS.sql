-- ============================================
-- SCRIPT SQL POUR AJOUTER DES VALEURS PAR DÉFAUT
-- Pour les colonnes NOT NULL sans défaut
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier les colonnes NOT NULL sans défaut
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
  AND column_default IS NULL
ORDER BY column_name;

-- ============================================
-- PARTIE 2: Ajouter une valeur par défaut pour descriptif
-- ============================================

-- Si descriptif est NOT NULL sans défaut, ajouter un défaut
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'descriptif'
    AND is_nullable = 'NO'
    AND column_default IS NULL
  ) THEN
    ALTER TABLE public.interventions 
    ALTER COLUMN descriptif SET DEFAULT 'Aucune description';
    
    RAISE NOTICE 'Valeur par défaut ajoutée à descriptif';
  ELSE
    RAISE NOTICE 'descriptif a déjà une valeur par défaut ou est nullable';
  END IF;
END $$;

-- ============================================
-- PARTIE 3: Ajouter une valeur par défaut pour type
-- ============================================

-- Si type est NOT NULL sans défaut, ajouter un défaut
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'type'
    AND is_nullable = 'NO'
    AND column_default IS NULL
  ) THEN
    ALTER TABLE public.interventions 
    ALTER COLUMN type SET DEFAULT 'maintenance';
    
    RAISE NOTICE 'Valeur par défaut ajoutée à type';
  ELSE
    RAISE NOTICE 'type a déjà une valeur par défaut ou est nullable';
  END IF;
END $$;

-- ============================================
-- PARTIE 4: Améliorer les triggers pour garantir les valeurs
-- ============================================

-- Améliorer la fonction sync_description_to_descriptif
CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  -- S'assurer que descriptif n'est JAMAIS NULL (contrainte NOT NULL)
  IF NEW.descriptif IS NULL OR NEW.descriptif = '' THEN
    IF NEW.description IS NOT NULL AND NEW.description != '' THEN
      NEW.descriptif = NEW.description;
    ELSE
      NEW.descriptif = COALESCE(
        (SELECT column_default::text 
         FROM information_schema.columns 
         WHERE table_schema = 'public' 
         AND table_name = 'interventions' 
         AND column_name = 'descriptif'),
        'Aucune description'
      );
    END IF;
  END IF;
  
  -- Synchroniser description si elle est NULL
  IF NEW.description IS NULL OR NEW.description = '' THEN
    NEW.description = NEW.descriptif;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Améliorer la fonction sync_status_to_statut
CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  -- S'assurer que statut n'est JAMAIS NULL (contrainte NOT NULL avec défaut)
  IF NEW.statut IS NULL OR NEW.statut = '' THEN
    IF NEW.status IS NOT NULL AND NEW.status != '' THEN
      CASE NEW.status
        WHEN 'scheduled' THEN NEW.statut = 'planifie';
        WHEN 'in_progress' THEN NEW.statut = 'en_cours';
        WHEN 'completed' THEN NEW.statut = 'termine';
        WHEN 'cancelled' THEN NEW.statut = 'annule';
        WHEN 'pending' THEN NEW.statut = 'en_attente';
        ELSE NEW.statut = NEW.status;
      END CASE;
    ELSE
      -- Utiliser la valeur par défaut de la colonne
      NEW.statut = COALESCE(
        (SELECT column_default::text 
         FROM information_schema.columns 
         WHERE table_schema = 'public' 
         AND table_name = 'interventions' 
         AND column_name = 'statut'),
        'en_cours'
      );
    END IF;
  END IF;
  
  -- Synchroniser status si elle est NULL
  IF NEW.status IS NULL OR NEW.status = '' THEN
    CASE NEW.statut
      WHEN 'planifie' THEN NEW.status = 'scheduled';
      WHEN 'en_cours' THEN NEW.status = 'in_progress';
      WHEN 'termine' THEN NEW.status = 'completed';
      WHEN 'annule' THEN NEW.status = 'cancelled';
      WHEN 'en_attente' THEN NEW.status = 'pending';
      ELSE NEW.status = NEW.statut;
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer une fonction pour garantir que type n'est jamais NULL
CREATE OR REPLACE FUNCTION ensure_type_not_null()
RETURNS TRIGGER AS $$
BEGIN
  -- S'assurer que type n'est JAMAIS NULL (contrainte NOT NULL)
  IF NEW.type IS NULL OR NEW.type = '' THEN
    NEW.type = COALESCE(
      (SELECT column_default::text 
       FROM information_schema.columns 
       WHERE table_schema = 'public' 
       AND table_name = 'interventions' 
       AND column_name = 'type'),
      'maintenance'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Créer le trigger pour type
DROP TRIGGER IF EXISTS trigger_ensure_type ON public.interventions;
CREATE TRIGGER trigger_ensure_type
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION ensure_type_not_null();

-- ============================================
-- PARTIE 5: Vérification
-- ============================================

-- Vérifier les valeurs par défaut
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('descriptif', 'type', 'statut')
ORDER BY column_name;

-- Vérifier les triggers
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY trigger_name, event_manipulation;

-- ============================================
-- PARTIE 6: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Ajoute des valeurs par défaut pour descriptif et type (si NOT NULL sans défaut)
-- 2. Améliore les triggers pour garantir que descriptif, statut et type ne sont jamais NULL
-- 3. Crée un nouveau trigger pour garantir que type n'est jamais NULL
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 
-- Maintenant, même si le code n'envoie pas descriptif ou type,
-- les valeurs par défaut et les triggers garantiront qu'ils sont toujours remplis
-- ============================================
