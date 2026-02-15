-- ============================================================================
-- VÉRIFICATION : STRUCTURE RÉELLE DES TABLES
-- ============================================================================
-- Ce script vérifie la structure réelle des tables pour comprendre
-- ce qui s'est passé avec les chauffeurs
-- ============================================================================

-- 1. VÉRIFIER LA STRUCTURE DE drivers
SELECT 
  'STRUCTURE drivers' as type,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'drivers'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. VÉRIFIER LA STRUCTURE DE driver_assignments
SELECT 
  'STRUCTURE driver_assignments' as type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'driver_assignments'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. COMPTER LES CHAUFFEURS (avec RLS désactivé temporairement)
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

SELECT 
  'TOTAL CHAUFFEURS (RLS OFF)' as type,
  COUNT(*) as nombre
FROM drivers;

-- 4. LISTER TOUS LES CHAUFFEURS (même si 0)
SELECT 
  'LISTE CHAUFFEURS' as type,
  id,
  nom,
  prenom,
  email,
  tel,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC;

-- 5. VÉRIFIER LES DRIVER_ASSIGNMENTS (peut contenir des références)
SELECT 
  'ASSIGNATIONS' as type,
  COUNT(*) as total_assignations,
  COUNT(DISTINCT driver_id) as chauffeurs_references
FROM driver_assignments
WHERE driver_id IS NOT NULL;

-- 6. LISTER LES ASSIGNATIONS AVEC LES IDs DE CHAUFFEURS
-- (Utilise uniquement les colonnes qui existent vraiment)
SELECT 
  'DÉTAILS ASSIGNATIONS' as type,
  id,
  driver_id,
  vehicle_id,
  assignment_date,
  organization_id,
  status
FROM driver_assignments
WHERE driver_id IS NOT NULL
ORDER BY assignment_date DESC
LIMIT 20;

-- 7. VÉRIFIER SI LES CHAUFFEURS EXISTENT ENCORE (via les IDs dans assignations)
SELECT 
  'VÉRIFICATION EXISTENCE' as type,
  da.driver_id,
  CASE 
    WHEN d.id IS NOT NULL THEN '✅ EXISTE'
    ELSE '❌ SUPPRIMÉ'
  END as statut,
  da.organization_id,
  da.assignment_date
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
ORDER BY da.assignment_date DESC
LIMIT 20;

-- 8. RÉACTIVER RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- 9. VÉRIFIER LES ORGANISATIONS
SELECT 
  'ORGANISATIONS' as type,
  id,
  name,
  created_at
FROM organizations
ORDER BY created_at DESC;
