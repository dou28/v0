-- ============================================
-- SCRIPT SQL DE VÉRIFICATION POST-RÉPARATION
-- Pour vérifier que tout est correctement configuré
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier les colonnes
-- ============================================

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN (
    'description', 'descriptif', 'status', 'statut', 'type',
    'lieu', 'factures', 'client_id', 'kilometrage', 'pieces',
    'cout', 'cout_total', 'priority', 'prestations_json', 'pieces_changees',
    'date', 'organization_id', 'vehicule_id'
  )
ORDER BY column_name;

-- ============================================
-- PARTIE 2: Vérifier les politiques RLS
-- ============================================

SELECT 
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 3: Vérifier les triggers
-- ============================================

SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'interventions'
ORDER BY trigger_name, event_manipulation;

-- ============================================
-- PARTIE 4: Vérifier que RLS est activé
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');

-- ============================================
-- PARTIE 5: Test de connexion (si vous êtes connecté)
-- ============================================

-- Vérifier que auth.uid() fonctionne
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role;

-- ============================================
-- RÉSUMÉ
-- ============================================
-- Si toutes les colonnes existent, les politiques RLS sont correctes,
-- et les triggers sont en place, alors tout devrait fonctionner.
-- 
-- Prochaines étapes :
-- 1. Videz complètement le cache du navigateur
-- 2. Fermez et rouvrez le navigateur
-- 3. Reconnectez-vous
-- 4. Rechargez la page
-- 5. Relancez le diagnostic
-- ============================================
