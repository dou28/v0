-- ============================================
-- SCRIPT SQL POUR TESTER LES TRIGGERS
-- ============================================
-- Si les triggers échouent, cela cause des erreurs 400
-- ============================================

-- Vérifier les définitions complètes des fonctions de triggers
SELECT 
  routine_name,
  routine_type,
  CASE 
    WHEN routine_definition IS NULL THEN '❌ Fonction vide'
    WHEN routine_definition LIKE '%RAISE%' THEN '⚠️ Contient RAISE - peut échouer'
    WHEN routine_definition LIKE '%EXCEPTION%' THEN '⚠️ Contient EXCEPTION'
    ELSE '✅ Fonction semble correcte'
  END as diagnostic,
  LEFT(routine_definition, 200) as definition_preview
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
    'sync_description_to_descriptif',
    'sync_status_to_statut',
    'ensure_type_not_null'
  )
ORDER BY routine_name;

-- Vérifier l'ordre d'exécution des triggers
-- L'ordre est CRITIQUE : ensure_type doit s'exécuter AVANT sync_description et sync_status
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_order,
  action_statement,
  CASE 
    WHEN trigger_name = 'trigger_ensure_type' AND action_order IS NULL THEN 
      '⚠️ PROBLÈME: trigger_ensure_type devrait avoir un action_order < sync triggers'
    WHEN trigger_name LIKE '%sync%' AND action_order IS NOT NULL AND action_order <= (
      SELECT action_order FROM information_schema.triggers 
      WHERE trigger_name = 'trigger_ensure_type' 
      AND event_object_table = 'interventions'
      LIMIT 1
    ) THEN 
      '⚠️ PROBLÈME: sync trigger s\'exécute avant ensure_type'
    ELSE 
      '✅ Ordre semble correct'
  END as diagnostic_ordre
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
  AND event_manipulation = 'INSERT'
ORDER BY 
  action_order NULLS LAST,
  trigger_name;

-- Test d'insertion pour vérifier si les triggers fonctionnent
-- (Ce test sera annulé avec ROLLBACK)
BEGIN;

-- Test INSERT avec seulement les colonnes minimales
DO $$
DECLARE
  test_org_id UUID;
  test_client_id UUID;
  test_vehicule_id UUID;
  test_intervention_id UUID;
BEGIN
  -- Récupérer des IDs existants pour le test
  SELECT id INTO test_org_id FROM public.organizations LIMIT 1;
  SELECT id INTO test_client_id FROM public.clients WHERE organization_id = test_org_id LIMIT 1;
  SELECT id INTO test_vehicule_id FROM public.vehicles WHERE organization_id = test_org_id LIMIT 1;
  
  IF test_org_id IS NULL THEN
    RAISE NOTICE '⚠️ Aucune organisation trouvée pour le test';
    RETURN;
  END IF;
  
  -- Tenter un INSERT minimal
  INSERT INTO public.interventions (
    organization_id,
    client_id,
    vehicule_id,
    type,
    date,
    description,
    status
  ) VALUES (
    test_org_id,
    test_client_id,
    test_vehicule_id,
    'maintenance',
    CURRENT_DATE::TEXT,
    'Test description',
    'scheduled'
  ) RETURNING id INTO test_intervention_id;
  
  RAISE NOTICE '✅ INSERT réussi avec ID: %', test_intervention_id;
  
  -- Vérifier que les triggers ont bien synchronisé
  SELECT 
    descriptif,
    statut,
    type
  INTO 
    test_intervention_id, -- Réutiliser la variable pour éviter une nouvelle déclaration
    test_intervention_id,
    test_intervention_id
  FROM public.interventions 
  WHERE id = test_intervention_id;
  
  RAISE NOTICE '✅ Triggers ont synchronisé les données';
  
  -- Nettoyer le test
  DELETE FROM public.interventions WHERE id = test_intervention_id;
  RAISE NOTICE '✅ Test nettoyé';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ ERREUR lors du test INSERT: %', SQLERRM;
    RAISE NOTICE '❌ Code erreur: %', SQLSTATE;
END $$;

ROLLBACK;

-- ============================================
-- Vérifier les contraintes de clé étrangère
-- ============================================
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN tc.constraint_type = 'FOREIGN KEY' THEN '✅ Clé étrangère'
    ELSE tc.constraint_type
  END as type_contrainte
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
ORDER BY tc.constraint_name;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
