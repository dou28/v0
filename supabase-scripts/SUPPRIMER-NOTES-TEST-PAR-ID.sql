-- ============================================================================
-- SUPPRESSION DIRECTE - Notes de test par ID
-- ============================================================================
-- Ce script supprime directement les notes de test listées par l'utilisateur
-- Contourne RLS en s'exécutant avec les permissions du rôle postgres
-- ============================================================================

-- IDs des notes de test à supprimer (fournis par l'utilisateur)
DELETE FROM notes
WHERE id IN (
  '274de63f-15a5-4f79-8eb2-f63b85a6d8f6', -- TEST_DELETE_1769360599430
  'c4c2cf1c-f88a-431f-995e-56279afc6199', -- TEST_1769360599321
  'aa595512-f379-4af0-bf65-f6972ff0f71e', -- TEST_DIAGNOSTIC_1769360595853
  'd58aa793-729b-47c7-a9e3-d83aae1ef8e5', -- TEST_DELETE_1769360581664
  'b4702c9c-d847-412c-81c9-767fea500182', -- TEST_1769360581556
  '83046305-a54d-41ea-aaba-220a369329f8', -- TEST_DIAGNOSTIC_1769360578213
  'f7ddca8c-d532-4826-b999-5710a4bd7942', -- TEST_DELETE_1769360572328
  'dfc764fd-f523-46e4-b38a-436dec4fd3fa', -- TEST_DIAGNOSTIC_1769360568914
  '9f71932e-7e55-4f10-872d-f0229ef27ac3', -- TEST_DIAGNOSTIC_1769360563574
  '9f665fa1-6ee7-458a-b28f-f3b4b6865479'  -- TEST_DIAGNOSTIC_1769360557285
);

-- Vérification
DO $$
DECLARE
  remaining_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO remaining_count
  FROM notes
  WHERE id IN (
    '274de63f-15a5-4f79-8eb2-f63b85a6d8f6',
    'c4c2cf1c-f88a-431f-995e-56279afc6199',
    'aa595512-f379-4af0-bf65-f6972ff0f71e',
    'd58aa793-729b-47c7-a9e3-d83aae1ef8e5',
    'b4702c9c-d847-412c-81c9-767fea500182',
    '83046305-a54d-41ea-aaba-220a369329f8',
    'f7ddca8c-d532-4826-b999-5710a4bd7942',
    'dfc764fd-f523-46e4-b38a-436dec4fd3fa',
    '9f71932e-7e55-4f10-872d-f0229ef27ac3',
    '9f665fa1-6ee7-458a-b28f-f3b4b6865479'
  );
  
  RAISE NOTICE E'\n✅ Suppression des notes de test terminée';
  RAISE NOTICE '   - Notes restantes: %', remaining_count;
  
  IF remaining_count = 0 THEN
    RAISE NOTICE E'\n✅ TOUTES LES NOTES DE TEST ONT ÉTÉ SUPPRIMÉES !';
  ELSE
    RAISE WARNING E'\n⚠️  % note(s) de test restante(s)', remaining_count;
  END IF;
END $$;
