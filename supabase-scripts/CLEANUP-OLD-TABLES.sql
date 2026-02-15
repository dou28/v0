-- ============================================
-- NETTOYAGE DES ANCIENNES TABLES
-- ============================================

-- Vérifier quelles tables existent
SELECT 
  '📊 TABLES ACTUELLES' as status,
  table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND (table_name LIKE '%_mco' OR table_name LIKE '%_sci')
ORDER BY table_name;

-- Si vous voyez des tables _mco ET _sci, exécutez ceci pour supprimer les _mco :
/*
DROP TABLE IF EXISTS clients_mco CASCADE;
DROP TABLE IF EXISTS vehicles_mco CASCADE;
DROP TABLE IF EXISTS interventions_mco CASCADE;
DROP TABLE IF EXISTS notes_mco CASCADE;
*/
