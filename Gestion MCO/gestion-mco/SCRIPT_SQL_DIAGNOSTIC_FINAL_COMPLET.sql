-- ============================================
-- SCRIPT SQL DE DIAGNOSTIC FINAL COMPLET
-- Pour identifier la cause exacte des erreurs 406 et 400
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier TOUTES les colonnes demandées dans SELECT
-- ============================================

-- Colonnes demandées dans DataContext.tsx ligne 238-241 pour interventions
SELECT 
  'interventions SELECT' as type_requete,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE PROBABLE DES ERREURS 406'
  END as statut,
  COALESCE(
    (SELECT data_type FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as data_type
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut DESC, column_name;

-- ============================================
-- PARTIE 2: Vérifier TOUTES les colonnes utilisées dans INSERT
-- ============================================

-- Colonnes utilisées dans MaintenanceManager.tsx ligne 271-294 pour interventions
SELECT 
  'interventions INSERT' as type_requete,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE PROBABLE DES ERREURS 400'
  END as statut,
  COALESCE(
    (SELECT 
      CASE 
        WHEN is_nullable = 'NO' AND column_default IS NULL THEN '⚠️ NOT NULL sans défaut'
        WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN '✅ NOT NULL avec défaut'
        ELSE '✅ Nullable'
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
-- PARTIE 3: Vérifier les colonnes NOT NULL sans défaut
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  '⚠️ PROBLÈME: NOT NULL sans défaut - Les triggers doivent la remplir' as probleme
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
  AND column_default IS NULL
  AND column_name IN ('type', 'descriptif', 'statut')
ORDER BY column_name;

-- ============================================
-- PARTIE 4: Vérifier les politiques RLS
-- ============================================

SELECT 
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 5: Vérifier que RLS est activé
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity,
  CASE 
    WHEN rowsecurity = true THEN '✅ RLS activé'
    ELSE '❌ RLS désactivé'
  END as statut
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- ============================================
-- PARTIE 6: Résumé des problèmes potentiels
-- ============================================

SELECT 
  'RÉSUMÉ' as type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name IN ('description', 'lieu', 'cout', 'factures', 'pieces_changees')
      AND column_name NOT IN (
        SELECT column_name FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'interventions'
      )
    ) THEN '❌ Colonnes manquantes dans SELECT'
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND is_nullable = 'NO' 
      AND column_default IS NULL
      AND column_name IN ('type', 'descriptif', 'statut')
    ) THEN '⚠️ Colonnes NOT NULL sans défaut (dépend des triggers)'
    ELSE '✅ Toutes les colonnes critiques existent'
  END as statut_global;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script vous donne un diagnostic complet :
-- 1. Quelles colonnes manquent dans SELECT (erreurs 406)
-- 2. Quelles colonnes manquent dans INSERT (erreurs 400)
-- 3. Quelles colonnes NOT NULL n'ont pas de défaut
-- 4. L'état des politiques RLS
-- 5. L'état de RLS (activé/désactivé)
-- 
-- Utilisez ces informations pour identifier la cause exacte
-- ============================================
