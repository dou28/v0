-- ============================================
-- CORRIGER LA CONTRAINTE CHECK SUR statut
-- ============================================
-- PROBLÈME : La contrainte CHECK limite les valeurs de statut
-- Le trigger mappe 'scheduled' → 'planifie', mais la contrainte ne l'accepte peut-être pas
-- ============================================

-- 1. Vérifier la contrainte actuelle
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition_actuelle
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
  AND conname LIKE '%statut%';

-- 2. Supprimer l'ancienne contrainte si elle existe
ALTER TABLE public.interventions
DROP CONSTRAINT IF EXISTS interventions_statut_check;

-- 3. Créer une nouvelle contrainte CHECK qui accepte toutes les valeurs que le trigger peut générer
-- Valeurs possibles : 'planifie', 'en_cours', 'termine', 'annule', 'en_attente'
ALTER TABLE public.interventions
ADD CONSTRAINT interventions_statut_check
CHECK (
  statut IN (
    'planifie',
    'en_cours', 
    'termine',
    'annule',
    'en_attente',
    'scheduled',  -- Pour compatibilité avec les anciennes données
    'in_progress',
    'completed',
    'cancelled',
    'pending'
  )
);

-- 4. Vérifier que la nouvelle contrainte est en place
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition_nouvelle
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
  AND conname = 'interventions_statut_check';

-- 5. Vérifier s'il y a d'autres contraintes CHECK sur interventions
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
ORDER BY conname;

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Supprime l'ancienne contrainte CHECK sur statut
-- 2. Crée une nouvelle contrainte qui accepte toutes les valeurs possibles
--    (françaises générées par le trigger + anglaises pour compatibilité)
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- ============================================
