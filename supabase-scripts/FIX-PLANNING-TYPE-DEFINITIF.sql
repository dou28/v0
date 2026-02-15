-- ============================================
-- CORRECTION DÉFINITIVE : Type "planning" toujours enregistré comme "entreprise"
-- ============================================

-- ÉTAPE 1 : Vérifier l'état actuel
DO $$
DECLARE
  default_val TEXT;
  constraint_exists BOOLEAN;
  constraint_def TEXT;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'DIAGNOSTIC INITIAL';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Vérifier la valeur par défaut
  SELECT column_default INTO default_val
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'organizations'
    AND column_name = 'type';
  
  IF default_val IS NULL THEN
    RAISE NOTICE '✅ Aucune valeur par défaut sur la colonne type';
  ELSE
    RAISE WARNING '⚠️ Valeur par défaut trouvée: %', default_val;
  END IF;
  
  -- Vérifier la contrainte CHECK
  SELECT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'organizations_type_check' 
    AND conrelid = 'organizations'::regclass
  ) INTO constraint_exists;
  
  IF constraint_exists THEN
    SELECT pg_get_constraintdef(oid) INTO constraint_def
    FROM pg_constraint
    WHERE conname = 'organizations_type_check' 
      AND conrelid = 'organizations'::regclass;
    RAISE NOTICE '📋 Contrainte CHECK actuelle: %', constraint_def;
  ELSE
    RAISE NOTICE '⚠️ Aucune contrainte CHECK trouvée';
  END IF;
END $$;

-- ÉTAPE 2 : Supprimer TOUTES les valeurs par défaut possibles
DO $$
BEGIN
  -- Vérifier si une valeur par défaut existe avant de la supprimer
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'organizations'
      AND column_name = 'type'
      AND column_default IS NOT NULL
  ) THEN
    ALTER TABLE organizations ALTER COLUMN type DROP DEFAULT;
    RAISE NOTICE '✅ Valeur par défaut supprimée';
  ELSE
    RAISE NOTICE 'ℹ️ Aucune valeur par défaut à supprimer';
  END IF;
END $$;

-- ÉTAPE 3 : Supprimer l'ancienne contrainte CHECK
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_type_check;

-- ÉTAPE 4 : Vérifier s'il y a des types invalides et les corriger
DO $$
DECLARE
  invalid_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO invalid_count
  FROM organizations
  WHERE type IS NULL OR type = '';
  
  IF invalid_count > 0 THEN
    RAISE NOTICE '⚠️ % organisations avec type NULL ou vide, mise à jour en "entreprise"', invalid_count;
    UPDATE organizations
    SET type = 'entreprise'
    WHERE type IS NULL OR type = '';
  END IF;
END $$;

-- ÉTAPE 5 : Recréer la contrainte CHECK avec "planning"
ALTER TABLE organizations 
ADD CONSTRAINT organizations_type_check 
CHECK (
  type IS NOT NULL 
  AND type IN (
    'fleet', 
    'multi-management', 
    'mechanic', 
    'budget', 
    'taxi-fleet', 
    'entreprise', 
    'planning'
  )
);

-- ÉTAPE 6 : Vérification finale
DO $$
DECLARE
  test_id UUID;
  test_type TEXT;
  test_name TEXT := 'TEST PLANNING ' || extract(epoch from now())::text;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'TEST D''INSERTION AVEC TYPE "planning"';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  
  -- Insérer une organisation de test
  BEGIN
    INSERT INTO organizations (name, type)
    VALUES (test_name, 'planning')
    RETURNING id, type INTO test_id, test_type;
    
    RAISE NOTICE '✅ Insertion réussie';
    RAISE NOTICE '   ID: %', test_id;
    RAISE NOTICE '   Type inséré: %', test_type;
    
    -- Vérifier le type réellement enregistré
    SELECT type INTO test_type
    FROM organizations
    WHERE id = test_id;
    
    RAISE NOTICE '   Type lu depuis la DB: %', test_type;
    
    -- Nettoyer
    DELETE FROM organizations WHERE id = test_id;
    RAISE NOTICE '   ✅ Organisation de test supprimée';
    
    IF test_type = 'planning' THEN
      RAISE NOTICE '';
      RAISE NOTICE '✅✅✅ SUCCÈS : Le type "planning" est correctement enregistré ! ✅✅✅';
    ELSE
      RAISE WARNING '';
      RAISE WARNING '❌❌❌ ÉCHEC : Le type a été modifié en "%" ❌❌❌', test_type;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '❌ Erreur lors du test: %', SQLERRM;
  END;
END $$;

-- ÉTAPE 7 : Afficher le résumé final
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'RÉSUMÉ';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ Valeur par défaut supprimée';
  RAISE NOTICE '✅ Contrainte CHECK recréée avec "planning"';
  RAISE NOTICE '';
  RAISE NOTICE '📝 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Vérifiez les logs ci-dessus pour confirmer le test';
  RAISE NOTICE '   2. Créez une organisation depuis l''interface avec type "planning"';
  RAISE NOTICE '   3. Vérifiez dans la console du navigateur les logs de débogage';
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;
