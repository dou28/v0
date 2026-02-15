-- ============================================
-- SCRIPT SQL POUR VÉRIFIER LES COLONNES DEMANDÉES DANS SELECT
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Colonnes demandées dans DataContext.tsx pour interventions
-- ============================================
-- id, vehicule_id, type, description, lieu, 
-- organization_id, created_at, cout, factures, pieces_changees

SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN (
    'id', 
    'vehicule_id', 
    'type', 
    'description', 
    'lieu', 
    'organization_id', 
    'created_at', 
    'cout', 
    'factures', 
    'pieces_changees'
  )
ORDER BY column_name;

-- ============================================
-- PARTIE 2: Colonnes demandées pour clients (SELECT *)
-- ============================================
-- Le code utilise SELECT * pour clients, donc toutes les colonnes sont nécessaires

SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
ORDER BY ordinal_position;

-- ============================================
-- PARTIE 3: Vérifier s'il manque des colonnes
-- ============================================

-- Colonnes demandées pour interventions qui pourraient manquer
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'description'
    ) THEN 'description: ✅ Existe'
    ELSE 'description: ❌ MANQUANTE'
  END as description_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'lieu'
    ) THEN 'lieu: ✅ Existe'
    ELSE 'lieu: ❌ MANQUANTE'
  END as lieu_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'cout'
    ) THEN 'cout: ✅ Existe'
    ELSE 'cout: ❌ MANQUANTE'
  END as cout_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'factures'
    ) THEN 'factures: ✅ Existe'
    ELSE 'factures: ❌ MANQUANTE'
  END as factures_status,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'pieces_changees'
    ) THEN 'pieces_changees: ✅ Existe'
    ELSE 'pieces_changees: ❌ MANQUANTE'
  END as pieces_changees_status;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script vérifie que toutes les colonnes demandées dans les SELECT existent
-- Si une colonne est marquée "MANQUANTE", c'est probablement la cause des erreurs 406
-- ============================================
