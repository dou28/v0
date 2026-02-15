-- ============================================================================
-- PLAN DE RÉCUPÉRATION : CHAUFFEURS SUPPRIMÉS
-- ============================================================================
-- Les chauffeurs ont été supprimés. Ce script vérifie la cause et propose
-- des solutions de récupération.
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : VÉRIFIER LA CAUSE DE LA SUPPRESSION
-- ============================================================================

-- Vérifier si des organisations ont été supprimées récemment
-- (CASCADE DELETE aurait supprimé tous les chauffeurs)
SELECT 
  'VÉRIFICATION ORGANISATIONS' as etape,
  COUNT(*) as total_organisations,
  STRING_AGG(id::text || ' - ' || COALESCE(name, 'Sans nom'), ', ') as liste_orgs
FROM organizations;

-- Vérifier la contrainte CASCADE
SELECT 
  'CONTRAINTE CASCADE' as etape,
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.table_name = 'drivers'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND kcu.column_name = 'organization_id';

-- ============================================================================
-- ÉTAPE 2 : VÉRIFIER LES SAUVEGARDES SUPABASE
-- ============================================================================

-- Note: Les sauvegardes Supabase ne sont pas accessibles via SQL
-- Vous devez aller dans Supabase Dashboard > Database > Backups
SELECT 
  'SAUVEGARDES' as etape,
  'Allez dans Supabase Dashboard > Database > Backups' as instruction,
  'Recherchez une sauvegarde avant la suppression' as action;

-- ============================================================================
-- ÉTAPE 3 : VÉRIFIER LES LOGS D'AUDIT (si activés)
-- ============================================================================

-- Vérifier si la table audit_log existe
SELECT 
  'LOGS AUDIT' as etape,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_name = 'audit_log' AND table_schema = 'public'
    ) THEN 'Table audit_log existe - Vérifiez les logs'
    ELSE 'Pas de table audit_log'
  END as statut;

-- ============================================================================
-- ÉTAPE 4 : VÉRIFIER LES DRIVER_ASSIGNMENTS (peut contenir des infos)
-- ============================================================================

-- Vérifier d'abord si la colonne driver_name existe
SELECT 
  'COLONNES driver_assignments' as etape,
  column_name
FROM information_schema.columns
WHERE table_name = 'driver_assignments'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Les driver_assignments peuvent contenir des références aux chauffeurs supprimés
SELECT 
  'ASSIGNATIONS RESTANTES' as etape,
  COUNT(*) as total_assignations,
  COUNT(DISTINCT driver_id) as chauffeurs_references
FROM driver_assignments
WHERE driver_id IS NOT NULL;

-- Lister les assignations avec les IDs de chauffeurs
SELECT 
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

-- Vérifier si ces chauffeurs existent encore
SELECT 
  'VÉRIFICATION EXISTENCE' as etape,
  da.driver_id,
  CASE 
    WHEN d.id IS NOT NULL THEN '✅ EXISTE'
    ELSE '❌ SUPPRIMÉ'
  END as statut,
  da.organization_id,
  COUNT(*) as nombre_assignations
FROM driver_assignments da
LEFT JOIN drivers d ON d.id = da.driver_id
WHERE da.driver_id IS NOT NULL
GROUP BY da.driver_id, da.organization_id, d.id
ORDER BY statut, da.driver_id;

-- ============================================================================
-- ÉTAPE 5 : SOLUTION TEMPORAIRE - CRÉER DES CHAUFFEURS DE TEST
-- ============================================================================

-- Si vous avez les noms dans driver_assignments, vous pouvez recréer les chauffeurs
-- Exemple (à adapter avec vos vraies données) :
/*
INSERT INTO drivers (nom, prenom, organization_id, statut)
SELECT 
  SPLIT_PART(driver_name, ' ', 1) as nom,
  SPLIT_PART(driver_name, ' ', 2) as prenom,
  organization_id,
  'Disponible' as statut
FROM driver_assignments
WHERE driver_name IS NOT NULL
  AND driver_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM drivers d 
    WHERE d.nom = SPLIT_PART(driver_assignments.driver_name, ' ', 1)
      AND d.prenom = SPLIT_PART(driver_assignments.driver_name, ' ', 2)
  )
GROUP BY driver_name, organization_id;
*/

-- ============================================================================
-- RÉSUMÉ DES SOLUTIONS
-- ============================================================================
-- 1. RESTAURATION DEPUIS BACKUP SUPABASE (Recommandé)
--    → Dashboard Supabase > Database > Backups
--    → Sélectionnez un point de restauration avant la suppression
--
-- 2. RECRÉATION MANUELLE
--    → Utilisez les noms dans driver_assignments pour recréer
--    → Ou recréez depuis vos fichiers Excel/CSV si vous en avez
--
-- 3. PRÉVENTION FUTURE
--    → Ajoutez une colonne is_deleted pour soft delete
--    → Créez une table drivers_archive pour sauvegarder avant suppression
-- ============================================================================
