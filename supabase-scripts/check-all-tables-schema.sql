-- 🔍 VÉRIFICATION : Structure de toutes les tables importantes

-- ============================================
-- TABLE : organizations
-- ============================================
SELECT 
  '📋 ORGANIZATIONS' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'organizations'
ORDER BY ordinal_position;

-- ============================================
-- TABLE : vehicles
-- ============================================
SELECT 
  '🚗 VEHICLES' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
ORDER BY ordinal_position;

-- ============================================
-- TABLE : drivers
-- ============================================
SELECT 
  '👨‍🔧 DRIVERS' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'drivers'
ORDER BY ordinal_position;

-- ============================================
-- TABLE : clients
-- ============================================
SELECT 
  '👥 CLIENTS' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'clients'
ORDER BY ordinal_position;
