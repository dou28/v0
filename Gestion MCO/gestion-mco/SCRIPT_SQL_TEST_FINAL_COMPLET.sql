-- ============================================
-- TEST FINAL COMPLET
-- ============================================
-- Teste un INSERT complet avec toutes les corrections en place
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
  
  RAISE NOTICE '=== DÉBUT DU TEST ===';
  RAISE NOTICE 'Organisation ID: %', test_org_id;
  RAISE NOTICE 'Client ID: %', test_client_id;
  RAISE NOTICE 'Véhicule ID: %', test_vehicule_id;
  
  -- Tenter un INSERT avec les mêmes colonnes que le code envoie
  -- Le code envoie : status: 'scheduled', type peut être 'maintenance' ou autre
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
    'maintenance',  -- Valeur qui devrait être acceptée maintenant
    CURRENT_DATE::TEXT,
    0,
    'Test description depuis script SQL final',
    'Test lieu',
    'Test pieces',
    100.50,
    120.60,
    '[]'::jsonb,
    'scheduled',  -- Le trigger devrait mapper vers 'planifie'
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
  
  RAISE NOTICE '=== RÉSULTAT APRÈS INSERT ===';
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
  
  -- Vérifier que les valeurs respectent les contraintes CHECK
  IF test_result.statut NOT IN ('planifie', 'en_cours', 'termine', 'annule', 'en_attente', 'scheduled', 'in_progress', 'completed', 'cancelled', 'pending') THEN
    RAISE EXCEPTION '❌ ERREUR: statut "%" ne respecte pas la contrainte CHECK', test_result.statut;
  END IF;
  
  IF test_result.type NOT IN ('mecanique', 'carrosserie', 'maintenance', 'vidange', 'revision', 'controle_technique', 'reparation', 'entretien', 'autre') THEN
    RAISE EXCEPTION '❌ ERREUR: type "%" ne respecte pas la contrainte CHECK', test_result.type;
  END IF;
  
  RAISE NOTICE '✅ Toutes les vérifications sont passées';
  RAISE NOTICE '✅ Toutes les colonnes NOT NULL sont remplies correctement';
  RAISE NOTICE '✅ Toutes les contraintes CHECK sont respectées';
  
  -- Nettoyer le test
  DELETE FROM public.interventions WHERE id = test_intervention_id;
  RAISE NOTICE '✅ Test nettoyé';
  RAISE NOTICE '=== FIN DU TEST - TOUT EST OK ===';
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '❌ ERREUR lors du test INSERT: %', SQLERRM;
    RAISE NOTICE '❌ Code erreur: %', SQLSTATE;
    RAISE NOTICE '❌ Détail: %', SQLERRM;
END $$;

-- ============================================
-- Vérification finale des contraintes
-- ============================================

SELECT 
  'Contraintes CHECK' as type_verification,
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
ORDER BY conname;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
