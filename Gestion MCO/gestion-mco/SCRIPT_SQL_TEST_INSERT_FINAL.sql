-- ============================================
-- SCRIPT SQL POUR TESTER UN INSERT COMPLET
-- ============================================
-- Teste si un INSERT fonctionne maintenant avec tous les triggers
-- ============================================

-- Test d'insertion avec les mêmes données que le code envoie
DO $$
DECLARE
  test_org_id UUID;
  test_client_id UUID;
  test_vehicule_id UUID;
  test_intervention_id UUID;
  test_result RECORD;
BEGIN
  -- Récupérer des IDs existants pour le test
  SELECT id INTO test_org_id FROM public.organizations LIMIT 1;
  
  IF test_org_id IS NULL THEN
    RAISE NOTICE '⚠️ Aucune organisation trouvée pour le test';
    RETURN;
  END IF;
  
  SELECT id INTO test_client_id FROM public.clients WHERE organization_id = test_org_id LIMIT 1;
  SELECT id INTO test_vehicule_id FROM public.vehicles WHERE organization_id = test_org_id LIMIT 1;
  
  RAISE NOTICE 'Organisation ID: %', test_org_id;
  RAISE NOTICE 'Client ID: %', test_client_id;
  RAISE NOTICE 'Véhicule ID: %', test_vehicule_id;
  
  -- Tenter un INSERT avec les mêmes colonnes que le code envoie
  INSERT INTO public.interventions (
    organization_id,
    client_id,
    vehicule_id,
    type,
    date,
    kilometrage,
    description,
    lieu,
    pieces,
    cout,
    cout_total,
    factures,
    status,
    priority,
    prestations_json
  ) VALUES (
    test_org_id,
    test_client_id,
    test_vehicule_id,
    'maintenance',
    CURRENT_DATE::TEXT,
    0,
    'Test description depuis script SQL',
    'Test lieu',
    'Test pieces',
    100.50,
    120.60,
    '[]'::jsonb,
    'scheduled',
    'medium',
    '[]'::jsonb
  ) RETURNING id INTO test_intervention_id;
  
  RAISE NOTICE '✅ INSERT réussi avec ID: %', test_intervention_id;
  
  -- Vérifier que les triggers ont bien synchronisé
  SELECT 
    id,
    descriptif,
    statut,
    type,
    description,
    status
  INTO test_result
  FROM public.interventions 
  WHERE id = test_intervention_id;
  
  RAISE NOTICE '✅ Résultat après INSERT:';
  RAISE NOTICE '   - descriptif: %', test_result.descriptif;
  RAISE NOTICE '   - statut: %', test_result.statut;
  RAISE NOTICE '   - type: %', test_result.type;
  RAISE NOTICE '   - description: %', test_result.description;
  RAISE NOTICE '   - status: %', test_result.status;
  
  -- Vérifier que les colonnes NOT NULL sont remplies
  IF test_result.descriptif IS NULL THEN
    RAISE EXCEPTION '❌ ERREUR: descriptif est NULL après INSERT';
  END IF;
  
  IF test_result.statut IS NULL THEN
    RAISE EXCEPTION '❌ ERREUR: statut est NULL après INSERT';
  END IF;
  
  IF test_result.type IS NULL THEN
    RAISE EXCEPTION '❌ ERREUR: type est NULL après INSERT';
  END IF;
  
  RAISE NOTICE '✅ Toutes les colonnes NOT NULL sont remplies correctement';
  
  -- Nettoyer le test
  DELETE FROM public.interventions WHERE id = test_intervention_id;
  RAISE NOTICE '✅ Test nettoyé';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ ERREUR lors du test INSERT: %', SQLERRM;
    RAISE NOTICE '❌ Code erreur: %', SQLSTATE;
    RAISE NOTICE '❌ Détail: %', SQLERRM;
END $$;

-- ============================================
-- Vérifier les contraintes de clé étrangère
-- ============================================
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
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
