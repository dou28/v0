-- ============================================
-- VÉRIFICATION CRITIQUE : Table vehicules vs vehicles
-- ============================================
-- PROBLÈME POTENTIEL :
-- La contrainte FK référence 'vehicules' mais le code utilise peut-être 'vehicles'
-- Cela causerait des erreurs 400 lors des INSERT
-- ============================================

-- Vérifier si les deux tables existent
SELECT 
  'vehicules' as nom_table,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicules'
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut;

SELECT 
  'vehicles' as nom_table,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicles'
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut;

-- Vérifier la contrainte de clé étrangère
SELECT 
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  CASE 
    WHEN ccu.table_name = 'vehicules' AND EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicles'
    ) THEN 
      '⚠️ PROBLÈME: FK référence vehicules mais vehicles existe aussi'
    WHEN ccu.table_name = 'vehicles' AND EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'vehicules'
    ) THEN 
      '⚠️ PROBLÈME: FK référence vehicles mais vehicules existe aussi'
    ELSE 
      '✅ OK'
  END as diagnostic
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name = 'interventions'
  AND tc.constraint_type = 'FOREIGN KEY'
  AND kcu.column_name = 'vehicule_id';

-- Vérifier les colonnes de la table interventions
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('vehicule_id', 'vehiculeId')
ORDER BY column_name;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
