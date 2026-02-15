-- ============================================
-- SCRIPT SQL POUR TESTER LES TRIGGERS ET AUTH.UID()
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier auth.uid() dans le contexte SQL
-- ============================================

-- Note: auth.uid() retournera NULL dans l'éditeur SQL car il n'y a pas de session
-- Mais cela nous permet de voir la structure
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  'Dans l''éditeur SQL, auth.uid() retourne NULL (normal)' as note;

-- ============================================
-- PARTIE 2: Vérifier les fonctions des triggers
-- ============================================

-- Vérifier que les fonctions existent
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
    'sync_description_to_descriptif',
    'sync_status_to_statut',
    'ensure_type_not_null'
  )
ORDER BY routine_name;

-- ============================================
-- PARTIE 3: Vérifier la structure des colonnes NOT NULL
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE 
    WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
      '⚠️ NOT NULL sans défaut - Le trigger DOIT la remplir'
    WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
      '✅ NOT NULL avec défaut'
    ELSE 
      '✅ Nullable'
  END as statut
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('type', 'descriptif', 'statut', 'description', 'status')
ORDER BY column_name;

-- ============================================
-- PARTIE 4: Vérifier les politiques RLS en détail
-- ============================================

SELECT 
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check,
  CASE 
    WHEN qual LIKE '%auth.uid()%' THEN '✅ Utilise auth.uid()'
    WHEN qual LIKE '%auth.role()%' THEN '✅ Utilise auth.role()'
    WHEN qual = 'true' THEN '⚠️ Permet tout (pour test)'
    ELSE '❓ Autre condition'
  END as type_verification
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
    ELSE '❌ RLS désactivé - Les politiques ne s''appliquent pas'
  END as statut
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename;

-- ============================================
-- PARTIE 6: Test manuel des triggers (à exécuter depuis l'application)
-- ============================================

-- Ces tests doivent être exécutés depuis l'application avec une session authentifiée
-- Mais vous pouvez voir la structure ici

-- Test 1: INSERT avec seulement description (le trigger devrait remplir descriptif)
/*
INSERT INTO public.interventions (
  type, description, status, organization_id
) VALUES (
  'maintenance', 'Test description', 'scheduled', 'votre-org-id-ici'
) RETURNING id, description, descriptif, status, statut, type;
*/

-- Test 2: INSERT sans description ni descriptif (le trigger devrait utiliser les défauts)
/*
INSERT INTO public.interventions (
  type, status, organization_id
) VALUES (
  'maintenance', 'scheduled', 'votre-org-id-ici'
) RETURNING id, description, descriptif, status, statut, type;
*/

-- ============================================
-- PARTIE 7: Diagnostic des erreurs possibles
-- ============================================

SELECT 
  'DIAGNOSTIC' as type,
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename = 'interventions' 
      AND rowsecurity = true
    ) THEN '❌ RLS désactivé sur interventions'
    WHEN NOT EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE schemaname = 'public' 
      AND tablename IN ('clients', 'interventions')
    ) THEN '❌ Aucune politique RLS'
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND is_nullable = 'NO' 
      AND column_default IS NULL
      AND column_name IN ('type', 'descriptif', 'statut')
    ) THEN '⚠️ Colonnes NOT NULL sans défaut (dépend des triggers)'
    ELSE '✅ Configuration semble correcte'
  END as diagnostic;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script vérifie :
-- 1. Les fonctions des triggers
-- 2. Les colonnes NOT NULL et leurs défauts
-- 3. Les politiques RLS et leur type de vérification
-- 4. L'état de RLS (activé/désactivé)
-- 5. Un diagnostic global
-- 
-- Si le diagnostic dit "Configuration semble correcte" mais les erreurs persistent,
-- le problème pourrait être :
-- - auth.uid() retourne NULL même pour les utilisateurs authentifiés
-- - Un problème avec la session JWT
-- - Un problème avec les en-têtes HTTP
-- - Un problème avec Supabase lui-même
-- ============================================
