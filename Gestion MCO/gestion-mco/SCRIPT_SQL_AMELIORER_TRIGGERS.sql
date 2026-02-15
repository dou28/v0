-- ============================================
-- SCRIPT SQL POUR AMÉLIORER LES TRIGGERS
-- S'assurer qu'ils remplissent TOUJOURS descriptif, statut et type
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Recréer la fonction sync_description_to_descriptif
-- ============================================

CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  -- PRIORITÉ 1: Si descriptif est fourni, l'utiliser
  IF NEW.descriptif IS NOT NULL AND NEW.descriptif != '' THEN
    -- Synchroniser vers description si elle est NULL
    IF NEW.description IS NULL OR NEW.description = '' THEN
      NEW.description = NEW.descriptif;
    END IF;
  -- PRIORITÉ 2: Si description est fournie, copier vers descriptif
  ELSIF NEW.description IS NOT NULL AND NEW.description != '' THEN
    NEW.descriptif = NEW.description;
  -- PRIORITÉ 3: Si les deux sont NULL, utiliser une valeur par défaut
  ELSE
    -- Utiliser la valeur par défaut de la colonne si elle existe
    NEW.descriptif = COALESCE(
      (SELECT column_default::text 
       FROM information_schema.columns 
       WHERE table_schema = 'public' 
       AND table_name = 'interventions' 
       AND column_name = 'descriptif'
       LIMIT 1),
      'Aucune description'
    );
    NEW.description = NEW.descriptif;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 2: Recréer la fonction sync_status_to_statut
-- ============================================

CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  -- PRIORITÉ 1: Si statut est fourni, l'utiliser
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
  -- PRIORITÉ 2: Si status est fourni, mapper vers statut
  ELSIF NEW.status IS NOT NULL AND NEW.status != '' THEN
    CASE NEW.status
      WHEN 'scheduled' THEN NEW.statut = 'planifie';
      WHEN 'in_progress' THEN NEW.statut = 'en_cours';
      WHEN 'completed' THEN NEW.statut = 'termine';
      WHEN 'cancelled' THEN NEW.statut = 'annule';
      WHEN 'pending' THEN NEW.statut = 'en_attente';
      ELSE NEW.statut = NEW.status;
    END CASE;
  -- PRIORITÉ 3: Si les deux sont NULL, utiliser la valeur par défaut
  ELSE
    -- Utiliser la valeur par défaut de la colonne si elle existe
    NEW.statut = COALESCE(
      (SELECT column_default::text 
       FROM information_schema.columns 
       WHERE table_schema = 'public' 
       AND table_name = 'interventions' 
       AND column_name = 'statut'
       LIMIT 1),
      'en_cours'
    );
    -- Mapper vers status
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

-- ============================================
-- PARTIE 3: Recréer la fonction ensure_type_not_null
-- ============================================

CREATE OR REPLACE FUNCTION ensure_type_not_null()
RETURNS TRIGGER AS $$
BEGIN
  -- S'assurer que type n'est JAMAIS NULL
  IF NEW.type IS NULL OR NEW.type = '' THEN
    -- Utiliser la valeur par défaut de la colonne si elle existe
    NEW.type = COALESCE(
      (SELECT column_default::text 
       FROM information_schema.columns 
       WHERE table_schema = 'public' 
       AND table_name = 'interventions' 
       AND column_name = 'type'
       LIMIT 1),
      'maintenance'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTIE 4: Recréer les triggers
-- ============================================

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

DROP TRIGGER IF EXISTS trigger_ensure_type ON public.interventions;
CREATE TRIGGER trigger_ensure_type
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION ensure_type_not_null();

-- ============================================
-- PARTIE 5: Vérification
-- ============================================

-- Vérifier les triggers
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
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
-- Ce script améliore les triggers pour qu'ils :
-- 1. Remplissent TOUJOURS descriptif, statut et type
-- 2. Utilisent les valeurs par défaut des colonnes si disponibles
-- 3. Synchronisent correctement description/descriptif et status/statut
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- 
-- Les triggers garantissent maintenant que descriptif, statut et type
-- sont TOUJOURS remplis, même si le code ne les fournit pas
-- ============================================
