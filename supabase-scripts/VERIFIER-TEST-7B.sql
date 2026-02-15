-- ============================================================================
-- VÉRIFICATION - Test 7b (Modification Véhicule)
-- ============================================================================
-- Ce script vérifie que la correction du test 7b est bien appliquée
-- ============================================================================

-- 1. Vérifier que la colonne 'couleur' existe
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.columns 
      WHERE table_name = 'vehicles' 
        AND column_name = 'couleur'
    ) THEN '✅ Colonne ''couleur'' existe'
    ELSE '❌ Colonne ''couleur'' manquante'
  END AS colonne_couleur;

-- 2. Vérifier les politiques RLS pour vehicles
SELECT 
  policyname,
  cmd,
  CASE 
    WHEN cmd = 'SELECT' THEN '✅ SELECT'
    WHEN cmd = 'INSERT' THEN '✅ INSERT'
    WHEN cmd = 'UPDATE' THEN '✅ UPDATE'
    WHEN cmd = 'DELETE' THEN '✅ DELETE'
    ELSE '⚠️ ' || cmd
  END AS statut
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'vehicles'
ORDER BY cmd;

-- 3. Résumé
DO $$
DECLARE
  couleur_exists BOOLEAN;
  policy_count INTEGER;
BEGIN
  -- Vérifier la colonne
  SELECT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'vehicles' 
      AND column_name = 'couleur'
  ) INTO couleur_exists;
  
  -- Compter les politiques
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies 
  WHERE schemaname = 'public' 
    AND tablename = 'vehicles';
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
  RAISE NOTICE '🔍 VÉRIFICATION TEST 7B';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE E'\n📋 Résultats:';
  RAISE NOTICE '   - Colonne ''couleur'': %', CASE WHEN couleur_exists THEN '✅ Existe' ELSE '❌ Manquante' END;
  RAISE NOTICE '   - Politiques RLS: %', policy_count;
  
  IF couleur_exists AND policy_count >= 4 THEN
    RAISE NOTICE E'\n✅ CORRECTION TEST 7B APPLIQUÉE AVEC SUCCÈS';
    RAISE NOTICE '   Le test 7b devrait maintenant fonctionner correctement.';
  ELSE
    RAISE WARNING E'\n⚠️ CORRECTION INCOMPLÈTE';
    IF NOT couleur_exists THEN
      RAISE WARNING '   - Colonne ''couleur'' manquante';
    END IF;
    IF policy_count < 4 THEN
      RAISE WARNING '   - Politiques RLS incomplètes (% au lieu de 4)', policy_count;
    END IF;
  END IF;
  
  RAISE NOTICE E'\n════════════════════════════════════════════════════════';
END $$;
