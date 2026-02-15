-- ============================================
-- SCRIPT SQL POUR ANALYSER LES ERREURS 406 ET 400
-- Les erreurs persistent même avec RLS permissif
-- Donc le problème ne vient PAS des politiques RLS
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier EXACTEMENT les colonnes demandées dans SELECT
-- ============================================

-- Colonnes demandées dans DataContext.tsx ligne 238-241 :
-- id, vehicule_id, type, description, lieu, organization_id, created_at, cout, factures, pieces_changees

SELECT 
  'Colonnes SELECT interventions' as type,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE DES ERREURS 406'
  END as statut,
  COALESCE(
    (SELECT 
      data_type || 
      CASE 
        WHEN is_nullable = 'NO' THEN ' NOT NULL'
        ELSE ''
      END ||
      CASE 
        WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default
        ELSE ''
      END
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as definition_complete
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut DESC, column_name;

-- ============================================
-- PARTIE 2: Vérifier les colonnes utilisées dans INSERT
-- ============================================

-- Colonnes utilisées dans MaintenanceManager.tsx ligne 271-294
SELECT 
  'Colonnes INSERT interventions' as type,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE DES ERREURS 400'
  END as statut,
  COALESCE(
    (SELECT 
      CASE 
        WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
          '⚠️ NOT NULL sans défaut - Le trigger DOIT la remplir'
        WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
          '✅ NOT NULL avec défaut: ' || column_default
        ELSE 
          '✅ Nullable'
      END
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as contrainte
FROM (VALUES 
  ('organization_id'), ('client_id'), ('vehicule_id'), ('type'), ('date'),
  ('kilometrage'), ('description'), ('lieu'), ('pieces'), ('cout'),
  ('cout_total'), ('factures'), ('status'), ('priority'), ('prestations_json'),
  ('descriptif'), ('statut')
) AS c(column_name)
ORDER BY statut DESC, column_name;

-- ============================================
-- PARTIE 3: Vérifier les triggers et leurs fonctions
-- ============================================

SELECT 
  t.trigger_name,
  t.event_manipulation,
  t.action_timing,
  r.routine_name as fonction,
  r.routine_definition IS NOT NULL as fonction_existe
FROM information_schema.triggers t
LEFT JOIN information_schema.routines r 
  ON r.routine_name = REPLACE(REPLACE(t.action_statement, 'EXECUTE FUNCTION ', ''), '()', '')
WHERE t.event_object_schema = 'public'
  AND t.event_object_table = 'interventions'
ORDER BY t.trigger_name, t.event_manipulation;

-- ============================================
-- PARTIE 4: Vérifier les contraintes NOT NULL
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
      '❌ PROBLÈME: NOT NULL sans défaut - Doit être rempli par trigger ou INSERT'
    WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
      '✅ OK: NOT NULL avec défaut'
    ELSE 
      '✅ OK: Nullable'
  END as diagnostic
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('type', 'descriptif', 'statut', 'description', 'status')
ORDER BY column_name;

-- ============================================
-- PARTIE 5: Test de la fonction ensure_type_not_null
-- ============================================

-- Vérifier que la fonction existe et est correcte
SELECT 
  routine_name,
  routine_type,
  data_type,
  CASE 
    WHEN routine_definition IS NULL THEN '❌ Fonction vide ou invalide'
    WHEN routine_definition LIKE '%NEW.type%' THEN '✅ Utilise NEW.type'
    ELSE '⚠️ Vérifier la définition'
  END as diagnostic
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'ensure_type_not_null';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script analyse en détail :
-- 1. Les colonnes demandées dans SELECT (erreurs 406)
-- 2. Les colonnes utilisées dans INSERT (erreurs 400)
-- 3. Les triggers et leurs fonctions
-- 4. Les contraintes NOT NULL
-- 5. La fonction ensure_type_not_null
-- 
-- Utilisez ces résultats pour identifier la cause exacte
-- ============================================
