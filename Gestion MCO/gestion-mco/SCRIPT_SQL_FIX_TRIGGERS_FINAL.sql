-- ============================================
-- SCRIPT SQL POUR CORRIGER LES TRIGGERS
-- S'assurer que descriptif et statut sont TOUJOURS remplis
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Améliorer la fonction sync_description_to_descriptif
-- ============================================

CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  -- PRIORITÉ 1: Si descriptif est fourni, l'utiliser (c'est la colonne NOT NULL)
  IF NEW.descriptif IS NOT NULL AND NEW.descriptif != '' THEN
    -- Si description n'est pas fournie, copier descriptif vers description
    IF NEW.description IS NULL OR NEW.description = '' THEN
      NEW.description = NEW.descriptif;
    END IF;
  -- PRIORITÉ 2: Si description est fournie mais descriptif est NULL, copier
  ELSIF NEW.description IS NOT NULL AND NEW.description != '' THEN
    NEW.descriptif = NEW.description;
  -- PRIORITÉ 3: Si les deux sont NULL, utiliser une valeur par défaut pour descriptif (NOT NULL)
  ELSE
    NEW.descriptif = 'Aucune description';
    NEW.description = 'Aucune description';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 2: Améliorer la fonction sync_status_to_statut
-- ============================================

CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  -- PRIORITÉ 1: Si statut est fourni, l'utiliser (c'est la colonne NOT NULL)
  IF NEW.statut IS NOT NULL AND NEW.statut != '' THEN
    -- Mapper statut vers status
    CASE NEW.statut
      WHEN 'planifie' THEN NEW.status = 'scheduled';
      WHEN 'en_cours' THEN NEW.status = 'in_progress';
      WHEN 'termine' THEN NEW.status = 'completed';
      WHEN 'annule' THEN NEW.status = 'cancelled';
      WHEN 'en_attente' THEN NEW.status = 'pending';
      ELSE NEW.status = NEW.statut;
    END CASE;
  -- PRIORITÉ 2: Si status est fourni mais statut est NULL, mapper vers statut
  ELSIF NEW.status IS NOT NULL AND NEW.status != '' THEN
    CASE NEW.status
      WHEN 'scheduled' THEN NEW.statut = 'planifie';
      WHEN 'in_progress' THEN NEW.statut = 'en_cours';
      WHEN 'completed' THEN NEW.statut = 'termine';
      WHEN 'cancelled' THEN NEW.statut = 'annule';
      WHEN 'pending' THEN NEW.statut = 'en_attente';
      ELSE NEW.statut = NEW.status;
    END CASE;
  -- PRIORITÉ 3: Si les deux sont NULL, utiliser la valeur par défaut pour statut (NOT NULL)
  ELSE
    NEW.statut = 'en_cours';
    NEW.status = 'in_progress';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 3: Vérifier que les triggers existent
-- ============================================

-- Les triggers devraient déjà exister, mais on les recrée au cas où
DROP TRIGGER IF EXISTS trigger_sync_description ON public.interventions;
CREATE TRIGGER trigger_sync_description
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_description_to_descriptif();

DROP TRIGGER IF EXISTS trigger_sync_status ON public.interventions;
CREATE TRIGGER trigger_sync_status
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_status_to_statut();

-- ============================================
-- PARTIE 4: Corriger les enregistrements existants qui ont NULL
-- ============================================

-- Corriger descriptif NULL
UPDATE public.interventions
SET descriptif = COALESCE(description, 'Aucune description')
WHERE descriptif IS NULL OR descriptif = '';

-- Corriger description NULL
UPDATE public.interventions
SET description = descriptif
WHERE description IS NULL OR description = '';

-- Corriger statut NULL
UPDATE public.interventions
SET statut = COALESCE(
  CASE status
    WHEN 'scheduled' THEN 'planifie'
    WHEN 'in_progress' THEN 'en_cours'
    WHEN 'completed' THEN 'termine'
    WHEN 'cancelled' THEN 'annule'
    WHEN 'pending' THEN 'en_attente'
    ELSE status
  END,
  'en_cours'
)
WHERE statut IS NULL OR statut = '';

-- Corriger status NULL
UPDATE public.interventions
SET status = COALESCE(
  CASE statut
    WHEN 'planifie' THEN 'scheduled'
    WHEN 'en_cours' THEN 'in_progress'
    WHEN 'termine' THEN 'completed'
    WHEN 'annule' THEN 'cancelled'
    WHEN 'en_attente' THEN 'pending'
    ELSE statut
  END,
  'in_progress'
)
WHERE status IS NULL OR status = '';

-- ============================================
-- PARTIE 5: Vérification
-- ============================================

-- Vérifier qu'il n'y a plus de NULL dans descriptif et statut
SELECT 
  COUNT(*) as total,
  COUNT(CASE WHEN descriptif IS NULL OR descriptif = '' THEN 1 END) as descriptif_null,
  COUNT(CASE WHEN statut IS NULL OR statut = '' THEN 1 END) as statut_null
FROM public.interventions;

-- ============================================
-- PARTIE 6: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Améliore les fonctions de synchronisation pour TOUJOURS remplir descriptif et statut
-- 2. Recrée les triggers avec les fonctions améliorées
-- 3. Corrige les enregistrements existants qui ont NULL
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 
-- Maintenant, même si le code n'envoie que "description" ou "status",
-- les triggers s'assureront que "descriptif" et "statut" sont TOUJOURS remplis
-- ============================================
