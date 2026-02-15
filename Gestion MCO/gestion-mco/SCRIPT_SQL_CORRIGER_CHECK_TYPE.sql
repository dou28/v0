-- ============================================
-- CORRIGER LA CONTRAINTE CHECK SUR type
-- ============================================
-- PROBLÈME : La contrainte CHECK limite type à 'mecanique' ou 'carrosserie'
-- Mais le trigger met 'maintenance' par défaut, ce qui viole la contrainte
-- ============================================

-- 1. Vérifier la contrainte actuelle
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition_actuelle
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
  AND conname LIKE '%type%';

-- 2. Vérifier quelles valeurs de type sont utilisées dans le code
-- Le code peut envoyer : 'maintenance', 'mecanique', 'carrosserie', etc.

-- 3. Supprimer l'ancienne contrainte
ALTER TABLE public.interventions
DROP CONSTRAINT IF EXISTS interventions_type_check;

-- 4. Créer une nouvelle contrainte CHECK qui accepte toutes les valeurs possibles
-- Valeurs possibles : 'mecanique', 'carrosserie', 'maintenance', et autres
ALTER TABLE public.interventions
ADD CONSTRAINT interventions_type_check
CHECK (
  type IN (
    'mecanique',
    'carrosserie',
    'maintenance',  -- Valeur par défaut du trigger
    'vidange',
    'revision',
    'controle_technique',
    'reparation',
    'entretien',
    'autre'
  )
);

-- 5. Vérifier que la nouvelle contrainte est en place
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition_nouvelle
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
  AND conname = 'interventions_type_check';

-- ============================================
-- ALTERNATIVE : Modifier le trigger pour mapper 'maintenance' → 'mecanique'
-- ============================================
-- Si vous préférez garder la contrainte stricte, modifiez le trigger :
-- Au lieu de mettre 'maintenance', mettre 'mecanique' par défaut

-- Option 1 : Modifier le trigger ensure_type_not_null
CREATE OR REPLACE FUNCTION ensure_type_not_null()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type IS NULL OR NEW.type = '' THEN
    -- Mapper vers une valeur acceptée par la contrainte CHECK
    NEW.type = 'mecanique';  -- Au lieu de 'maintenance'
  ELSIF NEW.type = 'maintenance' THEN
    -- Si le code envoie 'maintenance', le mapper vers 'mecanique'
    NEW.type = 'mecanique';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script propose DEUX solutions :
-- 
-- SOLUTION 1 (recommandée) : Élargir la contrainte CHECK pour accepter 'maintenance'
--   et d'autres valeurs courantes
-- 
-- SOLUTION 2 : Modifier le trigger pour mapper 'maintenance' → 'mecanique'
--   (garder la contrainte stricte)
-- 
-- Les deux solutions sont appliquées dans ce script.
-- Vous pouvez choisir celle qui vous convient le mieux.
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- ============================================
