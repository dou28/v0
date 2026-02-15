-- ============================================
-- SCRIPT SQL POUR SYNCHRONISER LES COLONNES
-- description <-> descriptif et status <-> statut
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciens triggers (si existants)
-- ============================================

DROP TRIGGER IF EXISTS trigger_sync_description ON public.interventions;
DROP TRIGGER IF EXISTS trigger_sync_status ON public.interventions;
DROP FUNCTION IF EXISTS sync_description_to_descriptif();
DROP FUNCTION IF EXISTS sync_status_to_statut();

-- ============================================
-- PARTIE 2: Créer la fonction pour synchroniser description/descriptif
-- ============================================

CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  -- Si description est fournie mais descriptif est NULL, copier description vers descriptif
  IF NEW.description IS NOT NULL AND (NEW.descriptif IS NULL OR NEW.descriptif = '') THEN
    NEW.descriptif = NEW.description;
  END IF;
  
  -- Si descriptif est fourni mais description est NULL, copier descriptif vers description
  IF NEW.descriptif IS NOT NULL AND (NEW.description IS NULL OR NEW.description = '') THEN
    NEW.description = NEW.descriptif;
  END IF;
  
  -- Si les deux sont fournis, garder descriptif comme source de vérité (car NOT NULL)
  IF NEW.description IS NOT NULL AND NEW.descriptif IS NOT NULL THEN
    -- Si description change, mettre à jour descriptif
    IF NEW.description != OLD.description THEN
      NEW.descriptif = NEW.description;
    END IF;
  END IF;
  
  -- S'assurer que descriptif n'est jamais NULL (contrainte NOT NULL)
  IF NEW.descriptif IS NULL OR NEW.descriptif = '' THEN
    NEW.descriptif = COALESCE(NEW.description, 'Aucune description');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 3: Créer la fonction pour synchroniser status/statut
-- ============================================

CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  -- Mapper les valeurs de status (anglais) vers statut (français)
  IF NEW.status IS NOT NULL THEN
    CASE NEW.status
      WHEN 'scheduled' THEN NEW.statut = 'planifie';
      WHEN 'in_progress' THEN NEW.statut = 'en_cours';
      WHEN 'completed' THEN NEW.statut = 'termine';
      WHEN 'cancelled' THEN NEW.statut = 'annule';
      WHEN 'pending' THEN NEW.statut = 'en_attente';
      ELSE 
        -- Si la valeur ne correspond à aucun mapping, utiliser la valeur telle quelle
        NEW.statut = NEW.status;
    END CASE;
  END IF;
  
  -- Mapper les valeurs de statut (français) vers status (anglais)
  IF NEW.statut IS NOT NULL AND (NEW.status IS NULL OR NEW.status = '') THEN
    CASE NEW.statut
      WHEN 'planifie' THEN NEW.status = 'scheduled';
      WHEN 'en_cours' THEN NEW.status = 'in_progress';
      WHEN 'termine' THEN NEW.status = 'completed';
      WHEN 'annule' THEN NEW.status = 'cancelled';
      WHEN 'en_attente' THEN NEW.status = 'pending';
      ELSE 
        -- Si la valeur ne correspond à aucun mapping, utiliser la valeur telle quelle
        NEW.status = NEW.statut;
    END CASE;
  END IF;
  
  -- S'assurer que statut n'est jamais NULL (contrainte NOT NULL avec défaut)
  IF NEW.statut IS NULL OR NEW.statut = '' THEN
    NEW.statut = COALESCE(
      CASE NEW.status
        WHEN 'scheduled' THEN 'planifie'
        WHEN 'in_progress' THEN 'en_cours'
        WHEN 'completed' THEN 'termine'
        WHEN 'cancelled' THEN 'annule'
        WHEN 'pending' THEN 'en_attente'
        ELSE NEW.status
      END,
      'en_cours'  -- Valeur par défaut
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 4: Créer les triggers
-- ============================================

-- Trigger pour description/descriptif (BEFORE INSERT OR UPDATE)
CREATE TRIGGER trigger_sync_description
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_description_to_descriptif();

-- Trigger pour status/statut (BEFORE INSERT OR UPDATE)
CREATE TRIGGER trigger_sync_status
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_status_to_statut();

-- ============================================
-- PARTIE 5: Synchroniser les données existantes
-- ============================================

-- Copier description vers descriptif pour les enregistrements existants
UPDATE public.interventions
SET descriptif = description
WHERE (descriptif IS NULL OR descriptif = '') 
  AND description IS NOT NULL 
  AND description != '';

-- Copier descriptif vers description pour les enregistrements existants
UPDATE public.interventions
SET description = descriptif
WHERE (description IS NULL OR description = '') 
  AND descriptif IS NOT NULL 
  AND descriptif != '';

-- Mapper status vers statut pour les enregistrements existants
UPDATE public.interventions
SET statut = CASE status
  WHEN 'scheduled' THEN 'planifie'
  WHEN 'in_progress' THEN 'en_cours'
  WHEN 'completed' THEN 'termine'
  WHEN 'cancelled' THEN 'annule'
  WHEN 'pending' THEN 'en_attente'
  ELSE COALESCE(status, 'en_cours')
END
WHERE (statut IS NULL OR statut = '') 
  AND status IS NOT NULL;

-- Mapper statut vers status pour les enregistrements existants
UPDATE public.interventions
SET status = CASE statut
  WHEN 'planifie' THEN 'scheduled'
  WHEN 'en_cours' THEN 'in_progress'
  WHEN 'termine' THEN 'completed'
  WHEN 'annule' THEN 'cancelled'
  WHEN 'en_attente' THEN 'pending'
  ELSE COALESCE(statut, 'in_progress')
END
WHERE (status IS NULL OR status = '') 
  AND statut IS NOT NULL;

-- ============================================
-- PARTIE 6: Vérification
-- ============================================

-- Vérifier que les triggers existent
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY trigger_name;

-- Vérifier quelques enregistrements pour voir la synchronisation
SELECT 
  id,
  description,
  descriptif,
  status,
  statut
FROM public.interventions
LIMIT 5;

-- ============================================
-- PARTIE 7: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Crée des triggers pour synchroniser automatiquement description/descriptif et status/statut
-- 2. Synchronise les données existantes
-- 3. S'assure que descriptif et statut ne sont jamais NULL (contraintes respectées)
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 
-- Maintenant, quand le code utilise "description" ou "status", 
-- les triggers copieront automatiquement vers "descriptif" et "statut"
-- ============================================
