-- ============================================
-- SCRIPT SQL POUR CORRIGER LA CONTRAINTE FK
-- ============================================
-- PROBLÈME IDENTIFIÉ :
-- La contrainte FK référence 'vehicules' mais le code utilise 'vehicles'
-- Cela cause des erreurs 400 lors des INSERT
-- ============================================

-- Vérifier quelle table existe vraiment
SELECT 
  'vehicules' as nom_table,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicules'
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut
UNION ALL
SELECT 
  'vehicles' as nom_table,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicles'
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut;

-- ============================================
-- CORRECTION : Supprimer l'ancienne FK et créer la nouvelle
-- ============================================

-- Supprimer l'ancienne contrainte si elle référence vehicules
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu
      ON tc.constraint_name = ccu.constraint_name
    WHERE tc.table_schema = 'public'
      AND tc.table_name = 'interventions'
      AND tc.constraint_type = 'FOREIGN KEY'
      AND ccu.table_name = 'vehicules'
  ) THEN
    ALTER TABLE public.interventions
    DROP CONSTRAINT IF EXISTS interventions_vehicule_id_fkey;
    
    RAISE NOTICE 'Ancienne contrainte FK supprimée (référençait vehicules)';
  END IF;
END $$;

-- Créer la nouvelle contrainte qui référence vehicles (si vehicles existe)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'vehicles'
  ) THEN
    -- Vérifier que la colonne vehicule_id existe
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'interventions'
        AND column_name = 'vehicule_id'
    ) THEN
      -- Créer la nouvelle contrainte FK vers vehicles
      ALTER TABLE public.interventions
      ADD CONSTRAINT interventions_vehicule_id_fkey
      FOREIGN KEY (vehicule_id)
      REFERENCES public.vehicles(id)
      ON DELETE SET NULL;
      
      RAISE NOTICE 'Nouvelle contrainte FK créée (référence vehicles)';
    ELSE
      RAISE NOTICE '⚠️ Colonne vehicule_id n''existe pas dans interventions';
    END IF;
  ELSE
    RAISE NOTICE '⚠️ Table vehicles n''existe pas - impossible de créer la FK';
  END IF;
END $$;

-- ============================================
-- Vérification finale
-- ============================================

SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN ccu.table_name = 'vehicles' THEN '✅ CORRECT: Référence vehicles'
    WHEN ccu.table_name = 'vehicules' THEN '❌ INCORRECT: Référence vehicules (doit être vehicles)'
    ELSE '⚠️ Vérifier'
  END as diagnostic
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name = 'interventions'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND kcu.column_name = 'vehicule_id';

-- ============================================
-- Rafraîchir le schéma Supabase
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Vérifie quelle table existe (vehicules ou vehicles)
-- 2. Supprime l'ancienne FK si elle référence vehicules
-- 3. Crée une nouvelle FK qui référence vehicles
-- 
-- Après l'exécution :
-- 1. Attendez 30-60 secondes
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- ============================================
