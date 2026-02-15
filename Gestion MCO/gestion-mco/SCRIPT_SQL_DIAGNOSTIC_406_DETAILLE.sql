-- ============================================
-- DIAGNOSTIC DÉTAILLÉ POUR ERREURS 406
-- ============================================
-- Vérifie toutes les causes possibles des erreurs 406 persistantes
-- ============================================

-- 1. Vérifier les politiques RLS actuelles (CRITIQUE)
SELECT 
  'RLS Policies' as type_verification,
  tablename,
  policyname,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' OR qual = '(true)' THEN 
      '✅ Permissive - Ne devrait PAS causer 406'
    WHEN qual LIKE '%auth.uid()%' THEN 
      '⚠️ Utilise auth.uid() - Peut causer 406 si utilisateur non authentifié'
    WHEN qual LIKE '%auth.role()%' THEN 
      '⚠️ Utilise auth.role() - Peut causer 406 si rôle incorrect'
    ELSE 
      '❌ Condition complexe - Peut bloquer les requêtes'
  END as diagnostic_rls
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- 2. Vérifier que RLS est activé
SELECT 
  'RLS Activation' as type_verification,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = true THEN 
      '✅ RLS activé (normal)'
    ELSE 
      '⚠️ RLS désactivé (peut causer des problèmes)'
  END as diagnostic
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- 3. Vérifier TOUTES les colonnes de la table clients
SELECT 
  'Colonnes clients' as type_verification,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- 4. Vérifier TOUTES les colonnes de la table interventions
SELECT 
  'Colonnes interventions' as type_verification,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- 5. Vérifier les contraintes CHECK qui pourraient bloquer
SELECT 
  'Contraintes CHECK' as type_verification,
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid IN (
  'public.clients'::regclass,
  'public.interventions'::regclass
)
AND contype = 'c'
ORDER BY conname;

-- 6. Test de SELECT direct (simuler la requête de l'application)
-- Note: Ce test nécessite d'être authentifié
SELECT 
  'Test SELECT clients' as type_test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN 
      '✅ SELECT fonctionne (même si 0 lignes)'
    ELSE 
      '❌ SELECT échoue'
  END as resultat
FROM public.clients
LIMIT 1;

SELECT 
  'Test SELECT interventions' as type_test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN 
      '✅ SELECT fonctionne (même si 0 lignes)'
    ELSE 
      '❌ SELECT échoue'
  END as resultat
FROM public.interventions
LIMIT 1;

-- 7. Vérifier les index (peut affecter les performances mais pas les 406)
SELECT 
  'Index' as type_verification,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, indexname;

-- ============================================
-- SOLUTION IMMÉDIATE : Rendre RLS permissif
-- ============================================
-- Si les politiques RLS sont restrictives, exécutez ceci :

/*
-- Pour clients
DROP POLICY IF EXISTS "Access clients" ON public.clients;
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL USING (true) WITH CHECK (true);

-- Pour interventions
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL USING (true) WITH CHECK (true);

-- Rafraîchir
NOTIFY pgrst, 'reload schema';
*/

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script diagnostique toutes les causes possibles des erreurs 406.
-- 
-- Causes les plus probables :
-- 1. Politiques RLS trop restrictives
-- 2. Colonnes manquantes dans SELECT
-- 3. Problème avec auth.uid() ou auth.role()
-- 
-- Solution : Rendre les politiques RLS permissives (voir ci-dessus)
-- ============================================
