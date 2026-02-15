-- ============================================================================
-- VÉRIFICATION : LES CHAUFFEURS ONT-ILS ÉTÉ SUPPRIMÉS ?
-- ============================================================================
-- Ce script vérifie si les chauffeurs existent encore ou ont été supprimés
-- ============================================================================

-- 1. DÉSACTIVER RLS TEMPORAIREMENT pour voir TOUT
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- 2. COMPTER TOUS LES CHAUFFEURS (même supprimés)
SELECT 
  'TOTAL BRUT (RLS désactivé)' as verification,
  COUNT(*) as nombre_chauffeurs
FROM drivers;

-- 3. VÉRIFIER S'IL Y A UNE COLONNE is_deleted ou deleted_at
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'drivers'
  AND table_schema = 'public'
  AND (column_name LIKE '%delete%' OR column_name LIKE '%archive%' OR column_name LIKE '%soft%');

-- 4. VÉRIFIER LES TRIGGERS (peut-être un trigger de soft delete)
SELECT 
  trigger_name,
  event_manipulation,
  action_statement,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'drivers'
  AND event_object_schema = 'public';

-- 5. VÉRIFIER L'HISTORIQUE DES MODIFICATIONS (si table d'audit existe)
SELECT 
  table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND (table_name LIKE '%audit%' OR table_name LIKE '%history%' OR table_name LIKE '%log%')
ORDER BY table_name;

-- 6. VÉRIFIER LES SAUVEGARDES SUPABASE (point-in-time recovery)
-- Note: Cette requête nécessite des privilèges admin
SELECT 
  'POINT-IN-TIME RECOVERY' as info,
  'Vérifiez dans Supabase Dashboard > Database > Backups' as instruction;

-- 7. LISTER TOUS LES CHAUFFEURS (même si 0)
SELECT 
  id,
  nom,
  prenom,
  email,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC;

-- 8. VÉRIFIER LES ORGANISATIONS (pour comprendre le contexte)
SELECT 
  id,
  name,
  created_at
FROM organizations
ORDER BY created_at DESC;

-- 9. RÉACTIVER RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- INTERPRÉTATION DES RÉSULTATS
-- ============================================================================
-- Si COUNT(*) = 0 même avec RLS désactivé :
--   → Les chauffeurs ont été SUPPRIMÉS définitivement
--   → Solution : Restauration depuis backup Supabase
--
-- Si COUNT(*) > 0 avec RLS désactivé mais 0 avec RLS activé :
--   → Les chauffeurs existent mais sont bloqués par RLS
--   → Solution : Corriger les politiques RLS
--
-- Si une colonne is_deleted existe :
--   → Soft delete activé, les données sont peut-être marquées comme supprimées
--   → Solution : UPDATE drivers SET is_deleted = false WHERE is_deleted = true;
-- ============================================================================
