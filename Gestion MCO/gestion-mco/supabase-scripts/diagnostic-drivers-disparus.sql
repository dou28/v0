-- ============================================================================
-- DIAGNOSTIC : CHAUFFEURS DISPARUS
-- ============================================================================
-- Script pour diagnostiquer pourquoi les chauffeurs ne s'affichent plus
-- ============================================================================

-- 1. Vérifier le nombre total de chauffeurs dans la base
SELECT 
  COUNT(*) as total_drivers,
  COUNT(DISTINCT organization_id) as organisations_avec_chauffeurs
FROM drivers;

-- 2. Lister tous les chauffeurs avec leur organisation
SELECT 
  id,
  nom,
  prenom,
  email,
  tel,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC
LIMIT 50;

-- 3. Vérifier les politiques RLS sur la table drivers
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY policyname;

-- 4. Vérifier si RLS est activé
SELECT 
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'drivers';

-- 5. Vérifier les chauffeurs par organisation (remplacer par votre organization_id)
-- Remplacer 'VOTRE_ORG_ID' par l'ID réel de votre organisation
SELECT 
  id,
  nom,
  prenom,
  email,
  tel,
  organization_id,
  created_at
FROM drivers
WHERE organization_id = 'abf6a3a9-3549-40d5-80d2-81d79c888d36'  -- ID de l'organisation depuis les logs
ORDER BY created_at DESC;

-- 6. Vérifier les chauffeurs sans organization_id (problème potentiel)
SELECT 
  COUNT(*) as drivers_sans_organization_id,
  STRING_AGG(id::text || ' - ' || COALESCE(nom, '') || ' ' || COALESCE(prenom, ''), ', ') as liste_ids
FROM drivers
WHERE organization_id IS NULL;

-- 7. Vérifier les index sur la table drivers
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'drivers'
  AND schemaname = 'public';

-- 8. Test de lecture avec l'utilisateur actuel (simuler ce que fait l'app)
-- Cette requête simule ce que fait getDriversByOrganization
SELECT 
  id, 
  nom, 
  prenom, 
  email, 
  tel, 
  statut, 
  organization_id, 
  created_at
FROM drivers
WHERE organization_id = 'abf6a3a9-3549-40d5-80d2-81d79c888d36'
ORDER BY created_at DESC
LIMIT 50;

-- 9. Vérifier les contraintes et foreign keys
SELECT
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'drivers'
  AND tc.table_schema = 'public';

-- 10. Vérifier les triggers sur la table drivers
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'drivers'
  AND event_object_schema = 'public';
