-- ============================================
-- VÉRIFICATION FINALE - TOUT EST CORRIGÉ
-- ============================================
-- Vérifie que toutes les corrections sont en place
-- ============================================

-- 1. Vérifier les colonnes SELECT
SELECT 
  'SELECT' as type_operation,
  COUNT(*) FILTER (WHERE EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = c.column_name
  )) as colonnes_existantes,
  COUNT(*) as colonnes_demandees,
  CASE 
    WHEN COUNT(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    )) = COUNT(*) THEN '✅ Toutes les colonnes existent'
    ELSE '❌ Des colonnes manquent'
  END as diagnostic
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name);

-- 2. Vérifier les colonnes INSERT
SELECT 
  'INSERT' as type_operation,
  COUNT(*) FILTER (WHERE EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = c.column_name
  )) as colonnes_existantes,
  COUNT(*) as colonnes_demandees,
  CASE 
    WHEN COUNT(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    )) = COUNT(*) THEN '✅ Toutes les colonnes existent'
    ELSE '❌ Des colonnes manquent'
  END as diagnostic
FROM (VALUES 
  ('organization_id'), ('client_id'), ('vehicule_id'), ('type'), ('date'),
  ('kilometrage'), ('description'), ('lieu'), ('pieces'), ('cout'),
  ('cout_total'), ('factures'), ('status'), ('priority'), ('prestations_json')
) AS c(column_name);

-- 3. Vérifier les triggers
SELECT 
  'Triggers' as type_verification,
  COUNT(*) as nombre_triggers,
  CASE 
    WHEN COUNT(*) >= 3 THEN '✅ Triggers en place'
    ELSE '❌ Triggers manquants'
  END as diagnostic
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
  AND trigger_name IN ('trigger_ensure_type', 'trigger_sync_description', 'trigger_sync_status');

-- 4. Vérifier les colonnes NOT NULL avec défaut
SELECT 
  'NOT NULL' as type_verification,
  COUNT(*) FILTER (WHERE column_default IS NOT NULL) as avec_defaut,
  COUNT(*) as total_not_null,
  CASE 
    WHEN COUNT(*) FILTER (WHERE column_default IS NOT NULL) = COUNT(*) THEN 
      '✅ Toutes les colonnes NOT NULL ont un défaut'
    ELSE 
      '⚠️ Certaines colonnes NOT NULL n''ont pas de défaut (mais les triggers les remplissent)'
  END as diagnostic
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
  AND column_name IN ('type', 'descriptif', 'statut');

-- 5. Vérifier la contrainte FK
SELECT 
  'Foreign Key' as type_verification,
  ccu.table_name as table_referencee,
  CASE 
    WHEN ccu.table_name = 'vehicles' THEN '✅ CORRECT: Référence vehicles'
    WHEN ccu.table_name = 'vehicules' THEN '❌ INCORRECT: Référence vehicules'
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
-- RÉSUMÉ FINAL
-- ============================================
SELECT 
  'RÉSUMÉ' as type,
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
    ) THEN '✅ TOUT EST CORRIGÉ - Prêt pour les tests'
    ELSE '⚠️ Vérifier les détails ci-dessus'
  END as statut_final;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
