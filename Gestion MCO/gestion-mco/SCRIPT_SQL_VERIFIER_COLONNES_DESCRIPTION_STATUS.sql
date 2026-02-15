-- ============================================
-- VÉRIFICATION CRITIQUE : Colonnes description et status
-- ============================================
-- Le code SELECT demande : description, status
-- Mais la base de données a : descriptif, statut
-- Si description/status n'existent PAS comme colonnes physiques,
-- le SELECT va échouer avec une erreur 406
-- ============================================

-- Vérifier TOUTES les colonnes de la table interventions
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN column_name IN ('description', 'status') THEN 
      '⚠️ CRITIQUE: Colonne demandée dans SELECT'
    WHEN column_name IN ('descriptif', 'statut') THEN 
      '✅ Colonne réelle dans la base'
    ELSE 
      'Colonne standard'
  END as importance
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY 
  CASE 
    WHEN column_name IN ('description', 'status', 'descriptif', 'statut') THEN 1
    ELSE 2
  END,
  column_name;

-- Vérifier spécifiquement si description et status existent
SELECT 
  'description' as colonne_demandee,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'description'
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut;

SELECT 
  'status' as colonne_demandee,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'status'
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut;

-- Vérifier si les triggers synchronisent correctement
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
  AND trigger_name LIKE '%sync%'
ORDER BY trigger_name;
