-- ============================================================================
-- Migration: Correction de la contrainte interventions_type_check
-- Date: 2026-01-28
-- Description: Assure que la contrainte accepte toutes les valeurs en minuscules
--              et ajoute un trigger pour normaliser automatiquement les types
-- ============================================================================

-- 1. Supprimer l'ancienne contrainte si elle existe
ALTER TABLE public.interventions
DROP CONSTRAINT IF EXISTS interventions_type_check;

-- 2. Créer une nouvelle contrainte CHECK qui accepte toutes les valeurs possibles
--    en minuscules (case-insensitive via LOWER)
ALTER TABLE public.interventions
ADD CONSTRAINT interventions_type_check
CHECK (
  LOWER(type) IN (
    'mecanique',
    'carrosserie',
    'maintenance',
    'vidange',
    'revision',
    'controle_technique',
    'reparation',
    'entretien',
    'autre'
  ) OR type IS NULL
);

-- 3. Créer une fonction pour normaliser automatiquement le type
CREATE OR REPLACE FUNCTION normalize_intervention_type()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type IS NOT NULL THEN
    -- Normaliser en minuscules
    NEW.type = LOWER(TRIM(NEW.type));
    
    -- Mapping des valeurs courantes
    CASE NEW.type
      WHEN 'révision' THEN NEW.type := 'revision';
      WHEN 'revision' THEN NEW.type := 'revision';
      WHEN 'contrôle technique' THEN NEW.type := 'controle_technique';
      WHEN 'controle technique' THEN NEW.type := 'controle_technique';
      WHEN 'réparation' THEN NEW.type := 'reparation';
      WHEN 'reparation' THEN NEW.type := 'reparation';
      WHEN 'mécanique' THEN NEW.type := 'mecanique';
      WHEN 'mecanique' THEN NEW.type := 'mecanique';
      WHEN 'maintenance' THEN NEW.type := 'mecanique';
      WHEN 'vidange' THEN NEW.type := 'vidange';
      WHEN 'entretien' THEN NEW.type := 'entretien';
      WHEN 'carrosserie' THEN NEW.type := 'carrosserie';
      ELSE
        -- Si la valeur n'est pas dans la liste, utiliser 'autre'
        IF NEW.type NOT IN ('mecanique', 'carrosserie', 'maintenance', 'vidange', 'revision', 'controle_technique', 'reparation', 'entretien', 'autre') THEN
          NEW.type := 'autre';
        END IF;
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Créer le trigger pour normaliser automatiquement
DROP TRIGGER IF EXISTS trigger_normalize_intervention_type ON public.interventions;
CREATE TRIGGER trigger_normalize_intervention_type
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION normalize_intervention_type();

-- 5. Commentaire pour documentation
COMMENT ON CONSTRAINT interventions_type_check ON public.interventions IS 
'Contrainte CHECK pour le type d''intervention. Accepte: mecanique, carrosserie, maintenance, vidange, revision, controle_technique, reparation, entretien, autre';

-- ============================================================================
-- FIN DE LA MIGRATION
-- ============================================================================
