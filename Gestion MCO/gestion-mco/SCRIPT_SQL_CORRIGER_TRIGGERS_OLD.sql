-- ============================================
-- SCRIPT SQL POUR CORRIGER LES TRIGGERS
-- ============================================
-- PROBLÈME IDENTIFIÉ :
-- La fonction sync_description_to_descriptif() utilise OLD.description
-- lors d'un INSERT, mais OLD n'existe pas lors d'un INSERT
-- Cela cause des erreurs 400
-- ============================================

-- Supprimer les anciens triggers
DROP TRIGGER IF EXISTS trigger_sync_description ON public.interventions;
DROP TRIGGER IF EXISTS trigger_sync_status ON public.interventions;
DROP TRIGGER IF EXISTS trigger_ensure_type ON public.interventions;

-- ============================================
-- CORRIGER la fonction sync_description_to_descriptif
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
  
  -- CORRECTION : Vérifier si c'est un UPDATE avant d'utiliser OLD
  IF TG_OP = 'UPDATE' THEN
    -- Si les deux sont fournis, garder descriptif comme source de vérité (car NOT NULL)
    IF NEW.description IS NOT NULL AND NEW.descriptif IS NOT NULL THEN
      -- Si description change, mettre à jour descriptif
      IF NEW.description != OLD.description THEN
        NEW.descriptif = NEW.description;
      END IF;
    END IF;
  ELSE
    -- Pour INSERT : si les deux sont fournis, utiliser description comme source
    IF NEW.description IS NOT NULL AND NEW.descriptif IS NOT NULL THEN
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
-- La fonction sync_status_to_statut est correcte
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
-- Créer ou remplacer la fonction ensure_type_not_null
-- ============================================

CREATE OR REPLACE FUNCTION ensure_type_not_null()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type IS NULL OR NEW.type = '' THEN
    NEW.type = 'maintenance';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Créer les triggers dans le BON ORDRE
-- ============================================
-- L'ordre est CRITIQUE : ensure_type doit s'exécuter EN PREMIER
-- ============================================

-- Trigger 1 : ensure_type (PRIORITÉ 1 - s'exécute en premier)
CREATE TRIGGER trigger_ensure_type
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION ensure_type_not_null();

-- Trigger 2 : sync_description (PRIORITÉ 2)
CREATE TRIGGER trigger_sync_description
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_description_to_descriptif();

-- Trigger 3 : sync_status (PRIORITÉ 3)
CREATE TRIGGER trigger_sync_status
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_status_to_statut();

-- ============================================
-- Vérification
-- ============================================

SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY trigger_name;

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- CORRECTIONS APPORTÉES :
-- 1. ✅ Correction de l'utilisation de OLD dans sync_description_to_descriptif
-- 2. ✅ Vérification de TG_OP avant d'utiliser OLD
-- 3. ✅ Ordre correct des triggers (ensure_type en premier)
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- ============================================
