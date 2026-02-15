-- ============================================
-- DIAGNOSTIC FINAL POUR ERREURS 406 ET 400
-- ============================================
-- Vérifie toutes les causes possibles des erreurs persistantes
-- ============================================

-- 1. Vérifier les colonnes SELECT (erreurs 406)
SELECT 
  'Colonnes SELECT' as type_verification,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut, column_name;

-- 2. Vérifier les colonnes INSERT (erreurs 400)
SELECT 
  'Colonnes INSERT' as type_verification,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 400'
  END as statut
FROM (VALUES 
  ('organization_id'), ('client_id'), ('vehicule_id'), ('type'), ('date'),
  ('kilometrage'), ('description'), ('lieu'), ('pieces'), ('cout'),
  ('cout_total'), ('factures'), ('status'), ('priority'), ('prestations_json')
) AS c(column_name)
ORDER BY statut, column_name;

-- 3. Vérifier les contraintes CHECK
SELECT 
  'Contraintes CHECK' as type_verification,
  conname as constraint_name,
  CASE 
    WHEN conname = 'interventions_statut_check' THEN 
      CASE 
        WHEN pg_get_constraintdef(oid) LIKE '%planifie%' AND pg_get_constraintdef(oid) LIKE '%en_cours%' THEN 
          '✅ Accepte toutes les valeurs nécessaires'
        ELSE 
          '⚠️ Vérifier les valeurs acceptées'
      END
    WHEN conname = 'interventions_type_check' THEN 
      CASE 
        WHEN pg_get_constraintdef(oid) LIKE '%maintenance%' THEN 
          '✅ Accepte maintenance'
        ELSE 
          '⚠️ Vérifier si maintenance est acceptée'
      END
    ELSE 
      'Autre contrainte'
  END as diagnostic
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
ORDER BY conname;

-- 4. Vérifier les triggers
SELECT 
  'Triggers' as type_verification,
  trigger_name,
  event_manipulation,
  action_timing,
  CASE 
    WHEN trigger_name IN ('trigger_ensure_type', 'trigger_sync_description', 'trigger_sync_status') THEN 
      '✅ Trigger en place'
    ELSE 
      'Autre trigger'
  END as diagnostic
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY trigger_name;

-- 5. Vérifier les contraintes FK
SELECT 
  'Foreign Keys' as type_verification,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  CASE 
    WHEN ccu.table_name = 'vehicles' AND kcu.column_name = 'vehicule_id' THEN 
      '✅ CORRECT: Référence vehicles'
    WHEN ccu.table_name = 'vehicules' AND kcu.column_name = 'vehicule_id' THEN 
      '❌ INCORRECT: Référence vehicules (doit être vehicles)'
    ELSE 
      'Autre FK'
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
ORDER BY kcu.column_name;

-- 6. Vérifier les colonnes NOT NULL avec défaut
SELECT 
  'Colonnes NOT NULL' as type_verification,
  column_name,
  is_nullable,
  column_default,
  CASE 
    WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
      '✅ NOT NULL avec défaut'
    WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
      '⚠️ NOT NULL sans défaut (le trigger DOIT la remplir)'
    ELSE 
      '✅ Nullable'
  END as diagnostic
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('type', 'descriptif', 'statut')
ORDER BY column_name;

-- 7. Vérifier les politiques RLS
SELECT 
  'RLS Policies' as type_verification,
  tablename,
  policyname,
  cmd,
  CASE 
    WHEN qual LIKE '%true%' OR qual = 'true' THEN 
      '✅ Permissive (USING true)'
    WHEN qual LIKE '%auth.uid()%' THEN 
      '✅ Utilise auth.uid()'
    ELSE 
      'Autre politique'
  END as diagnostic
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('interventions', 'clients')
ORDER BY tablename, policyname;

-- ============================================
-- RÉSUMÉ FINAL
-- ============================================

SELECT 
  'RÉSUMÉ FINAL' as type,
  CASE 
    WHEN (
      -- Toutes les colonnes SELECT existent
      (SELECT COUNT(*) FROM (VALUES ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
        ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')) AS c(column_name)
       WHERE EXISTS (SELECT 1 FROM information_schema.columns 
                     WHERE table_schema = 'public' AND table_name = 'interventions' 
                     AND column_name = c.column_name)) = 10
      -- Toutes les colonnes INSERT existent
      AND (SELECT COUNT(*) FROM (VALUES ('organization_id'), ('client_id'), ('vehicule_id'), ('type'), ('date'),
        ('kilometrage'), ('description'), ('lieu'), ('pieces'), ('cout'),
        ('cout_total'), ('factures'), ('status'), ('priority'), ('prestations_json')) AS c(column_name)
       WHERE EXISTS (SELECT 1 FROM information_schema.columns 
                     WHERE table_schema = 'public' AND table_name = 'interventions' 
                     AND column_name = c.column_name)) = 15
      -- Les triggers existent
      AND (SELECT COUNT(*) FROM information_schema.triggers
           WHERE event_object_schema = 'public' AND event_object_table = 'interventions'
           AND trigger_name IN ('trigger_ensure_type', 'trigger_sync_description', 'trigger_sync_status')) >= 3
      -- La FK référence vehicles
      AND EXISTS (SELECT 1 FROM information_schema.table_constraints tc
                  JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
                  JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
                  WHERE tc.table_schema = 'public' AND tc.table_name = 'interventions'
                  AND tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'vehicule_id'
                  AND ccu.table_name = 'vehicles')
      -- Les contraintes CHECK existent
      AND EXISTS (SELECT 1 FROM pg_constraint
                  WHERE conrelid = 'public.interventions'::regclass
                  AND contype = 'c' AND conname = 'interventions_statut_check')
      AND EXISTS (SELECT 1 FROM pg_constraint
                  WHERE conrelid = 'public.interventions'::regclass
                  AND contype = 'c' AND conname = 'interventions_type_check')
    ) THEN '✅ TOUT EST CORRIGÉ - Si erreurs persistent, vérifier RLS ou cache'
    ELSE '⚠️ Vérifier les détails ci-dessus'
  END as statut_final;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
