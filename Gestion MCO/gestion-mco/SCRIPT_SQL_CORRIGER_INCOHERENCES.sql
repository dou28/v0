-- ============================================
-- SCRIPT SQL POUR CORRIGER LES INCOHÉRENCES
-- Entre le code (description, status) et la base (descriptif, statut)
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Ajouter les colonnes manquantes utilisées par le code
-- ============================================

-- lieu (utilisé dans le code mais absent du schéma)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'lieu'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN lieu TEXT;
    
    RAISE NOTICE 'Colonne lieu ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne lieu existe déjà dans la table interventions';
  END IF;
END $$;

-- factures (utilisé dans le code)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'factures'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN factures TEXT;
    
    RAISE NOTICE 'Colonne factures ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne factures existe déjà dans la table interventions';
  END IF;
END $$;

-- ============================================
-- PARTIE 2: Créer des alias pour compatibilité
-- Le code utilise "description" et "status" mais la base a "descriptif" et "statut"
-- ============================================

-- Créer une vue ou utiliser des triggers pour mapper description -> descriptif et status -> statut
-- OU créer des colonnes alias (mais PostgreSQL ne supporte pas les alias de colonnes)

-- Solution : Créer des colonnes "description" et "status" qui pointent vers "descriptif" et "statut"
-- En utilisant des triggers pour synchroniser

-- Colonne "description" (alias de descriptif)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'description'
  ) THEN
    -- Créer la colonne description comme nullable (le code l'utilise)
    ALTER TABLE public.interventions 
    ADD COLUMN description TEXT;
    
    -- Copier les données de descriptif vers description
    UPDATE public.interventions 
    SET description = descriptif 
    WHERE description IS NULL AND descriptif IS NOT NULL;
    
    RAISE NOTICE 'Colonne description ajoutée (alias de descriptif)';
  ELSE
    RAISE NOTICE 'Colonne description existe déjà';
  END IF;
END $$;

-- Colonne "status" (alias de statut)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'status'
  ) THEN
    -- Créer la colonne status comme nullable (le code l'utilise)
    ALTER TABLE public.interventions 
    ADD COLUMN status TEXT;
    
    -- Copier les données de statut vers status
    UPDATE public.interventions 
    SET status = statut 
    WHERE status IS NULL AND statut IS NOT NULL;
    
    RAISE NOTICE 'Colonne status ajoutée (alias de statut)';
  ELSE
    RAISE NOTICE 'Colonne status existe déjà';
  END IF;
END $$;

-- ============================================
-- PARTIE 3: Créer des triggers pour synchroniser description/descriptif et status/statut
-- ============================================

-- Trigger pour synchroniser description -> descriptif (quand description est modifiée)
CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.description IS NOT NULL AND (NEW.descriptif IS NULL OR NEW.descriptif != NEW.description) THEN
    NEW.descriptif = NEW.description;
  END IF;
  IF NEW.descriptif IS NOT NULL AND (NEW.description IS NULL OR NEW.description != NEW.descriptif) THEN
    NEW.description = NEW.descriptif;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_description ON public.interventions;
CREATE TRIGGER trigger_sync_description
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_description_to_descriptif();

-- Trigger pour synchroniser status -> statut (quand status est modifié)
CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IS NOT NULL THEN
    -- Mapper les valeurs de status vers statut
    CASE NEW.status
      WHEN 'scheduled' THEN NEW.statut = 'planifie';
      WHEN 'in_progress' THEN NEW.statut = 'en_cours';
      WHEN 'completed' THEN NEW.statut = 'termine';
      WHEN 'cancelled' THEN NEW.statut = 'annule';
      ELSE NEW.statut = NEW.status;
    END CASE;
  END IF;
  IF NEW.statut IS NOT NULL AND (NEW.status IS NULL OR NEW.status != NEW.statut) THEN
    -- Mapper les valeurs de statut vers status
    CASE NEW.statut
      WHEN 'planifie' THEN NEW.status = 'scheduled';
      WHEN 'en_cours' THEN NEW.status = 'in_progress';
      WHEN 'termine' THEN NEW.status = 'completed';
      WHEN 'annule' THEN NEW.status = 'cancelled';
      ELSE NEW.status = NEW.statut;
    END CASE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_sync_status ON public.interventions;
CREATE TRIGGER trigger_sync_status
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_status_to_statut();

-- ============================================
-- PARTIE 4: S'assurer que descriptif et statut ont des valeurs par défaut lors des INSERT
-- ============================================

-- Mettre à jour la contrainte pour permettre NULL temporairement (géré par le trigger)
-- OU s'assurer que les valeurs par défaut sont correctes

-- S'assurer que statut a toujours une valeur (déjà fait avec DEFAULT 'en_cours')
-- S'assurer que descriptif a une valeur si description est fournie (géré par le trigger)

-- ============================================
-- PARTIE 5: Vérification
-- ============================================

SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('description', 'descriptif', 'status', 'statut', 'lieu', 'factures')
ORDER BY column_name;

-- ============================================
-- PARTIE 6: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Ajoute les colonnes manquantes (lieu, factures)
-- 2. Crée des colonnes alias (description, status) pour compatibilité avec le code
-- 3. Crée des triggers pour synchroniser description/descriptif et status/statut
-- 4. Mappe automatiquement les valeurs entre les deux systèmes
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- ============================================
