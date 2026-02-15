-- ============================================
-- SCRIPT SQL POUR IDENTIFIER LA CAUSE EXACTE
-- Des erreurs 406 et 400 (même avec RLS permissif)
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier EXACTEMENT les colonnes SELECT
-- ============================================
-- Code demande: id, vehicule_id, type, description, lieu, 
--                organization_id, created_at, cout, factures, pieces_changees

SELECT 
  c.column_name as colonne_demandee,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut,
  COALESCE(
    (SELECT data_type FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as type_donnees
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut, column_name;

-- ============================================
-- PARTIE 2: Vérifier les colonnes NOT NULL pour INSERT
-- ============================================
-- Le code envoie: organization_id, client_id, vehicule_id, type, date,
--                 kilometrage, description, lieu, pieces, cout, cout_total,
--                 factures, status, priority, prestations_json
-- Mais descriptif et statut sont NOT NULL et doivent être remplis par les triggers

SELECT 
  column_name,
  is_nullable,
  column_default,
  CASE 
    WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
      '❌ PROBLÈME: NOT NULL sans défaut - Le trigger DOIT la remplir'
    WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
      '✅ OK: NOT NULL avec défaut'
    ELSE 
      '✅ OK: Nullable'
  END as diagnostic
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('type', 'descriptif', 'statut')
ORDER BY column_name;

-- ============================================
-- PARTIE 3: Vérifier que les fonctions des triggers existent et sont valides
-- ============================================

SELECT 
  routine_name,
  routine_type,
  CASE 
    WHEN routine_definition IS NULL THEN '❌ Fonction vide'
    WHEN routine_definition LIKE '%NEW.type%' OR routine_definition LIKE '%NEW.descriptif%' OR routine_definition LIKE '%NEW.statut%' THEN 
      '✅ Fonction semble correcte'
    ELSE 
      '⚠️ Vérifier la définition'
  END as diagnostic,
  LENGTH(routine_definition) as taille_definition
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
    'sync_description_to_descriptif',
    'sync_status_to_statut',
    'ensure_type_not_null'
  )
ORDER BY routine_name;

-- ============================================
-- PARTIE 4: Vérifier l'ordre d'exécution des triggers
-- ============================================
-- L'ordre est important : ensure_type doit s'exécuter AVANT sync_description et sync_status

SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_order,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY 
  CASE event_manipulation 
    WHEN 'INSERT' THEN 1 
    WHEN 'UPDATE' THEN 2 
  END,
  action_order NULLS LAST,
  trigger_name;

-- ============================================
-- PARTIE 5: Résumé des problèmes potentiels
-- ============================================

SELECT 
  'RÉSUMÉ' as type,
  CASE 
    -- Vérifier si des colonnes SELECT manquent
    WHEN EXISTS (
      SELECT 1 FROM (VALUES 
        ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
        ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
      ) AS c(column_name)
      WHERE NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'interventions' 
        AND column_name = c.column_name
      )
    ) THEN '❌ Colonnes manquantes dans SELECT (erreurs 406)'
    -- Vérifier si des colonnes NOT NULL n'ont pas de défaut
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND is_nullable = 'NO' 
      AND column_default IS NULL
      AND column_name IN ('type', 'descriptif', 'statut')
    ) THEN '⚠️ Colonnes NOT NULL sans défaut (dépend des triggers - erreurs 400 possibles)'
    -- Vérifier si les fonctions des triggers existent
    WHEN NOT EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_schema = 'public' 
      AND routine_name IN ('sync_description_to_descriptif', 'sync_status_to_statut', 'ensure_type_not_null')
    ) THEN '❌ Fonctions des triggers manquantes'
    ELSE '✅ Configuration semble correcte - Problème ailleurs'
  END as diagnostic_global;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script identifie la cause exacte des erreurs 406 et 400
-- même quand RLS est permissif
-- 
-- Causes possibles :
-- 1. Colonnes manquantes dans SELECT → Erreurs 406
-- 2. Colonnes NOT NULL non remplies → Erreurs 400
-- 3. Triggers qui échouent → Erreurs 400
-- 4. Problèmes avec le format des données
-- ============================================
