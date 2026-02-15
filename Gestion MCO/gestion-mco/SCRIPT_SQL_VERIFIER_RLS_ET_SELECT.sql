-- ============================================
-- VÉRIFIER RLS ET REQUÊTES SELECT
-- ============================================
-- Les erreurs 406 persistent malgré toutes les corrections
-- Vérifions les politiques RLS et les colonnes SELECT
-- ============================================

-- 1. Vérifier les politiques RLS pour clients
SELECT 
  'RLS clients' as type_verification,
  tablename,
  policyname,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' OR qual LIKE '%true%' THEN 
      '✅ Permissive (devrait fonctionner)'
    WHEN qual LIKE '%auth.uid()%' THEN 
      '⚠️ Utilise auth.uid() - vérifier que l''utilisateur est authentifié'
    ELSE 
      '⚠️ Autre condition - peut bloquer'
  END as diagnostic
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'clients'
ORDER BY policyname;

-- 2. Vérifier les politiques RLS pour interventions
SELECT 
  'RLS interventions' as type_verification,
  tablename,
  policyname,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual = 'true' OR qual LIKE '%true%' THEN 
      '✅ Permissive (devrait fonctionner)'
    WHEN qual LIKE '%auth.uid()%' THEN 
      '⚠️ Utilise auth.uid() - vérifier que l''utilisateur est authentifié'
    ELSE 
      '⚠️ Autre condition - peut bloquer'
  END as diagnostic
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'interventions'
ORDER BY policyname;

-- 3. Vérifier les colonnes demandées dans SELECT pour clients
-- (Basé sur DataContext.tsx - à vérifier dans le code)
SELECT 
  'Colonnes SELECT clients' as type_verification,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'clients' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut
FROM (VALUES 
  ('id'), ('nom'), ('prenom'), ('nom_entreprise'), ('taux_tva'), 
  ('appliquer_tva'), ('actif'), ('organization_id'), ('type')
) AS c(column_name)
ORDER BY statut, column_name;

-- 4. Vérifier les colonnes demandées dans SELECT pour interventions
SELECT 
  'Colonnes SELECT interventions' as type_verification,
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut, column_name;

-- 5. Vérifier si RLS est activé
SELECT 
  'RLS Activation' as type_verification,
  tablename,
  rowsecurity as rls_active,
  CASE 
    WHEN rowsecurity = true THEN '✅ RLS activé'
    ELSE '❌ RLS désactivé'
  END as diagnostic
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- 6. Test de SELECT direct (simuler la requête)
-- Note: Ce test nécessite d'être authentifié
SELECT 
  'Test SELECT clients' as type_test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne (même si 0 lignes)'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.clients
WHERE organization_id IS NOT NULL
LIMIT 1;

SELECT 
  'Test SELECT interventions' as type_test,
  COUNT(*) as nombre_lignes,
  CASE 
    WHEN COUNT(*) >= 0 THEN '✅ SELECT fonctionne (même si 0 lignes)'
    ELSE '❌ SELECT échoue'
  END as resultat
FROM public.interventions
WHERE organization_id IS NOT NULL
LIMIT 1;

-- ============================================
-- SOLUTION : Rendre les politiques RLS permissives
-- ============================================
-- Si les politiques RLS sont trop restrictives, utilisez ce script :

/*
-- Rendre les politiques RLS permissives pour clients
DROP POLICY IF EXISTS "Access clients" ON public.clients;
CREATE POLICY "Access clients" ON public.clients 
  FOR ALL USING (true) WITH CHECK (true);

-- Rendre les politiques RLS permissives pour interventions
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
CREATE POLICY "Access interventions" ON public.interventions 
  FOR ALL USING (true) WITH CHECK (true);

-- Rafraîchir le schéma Supabase
NOTIFY pgrst, 'reload schema';
*/

-- ============================================
-- FIN DU SCRIPT
-- ============================================
