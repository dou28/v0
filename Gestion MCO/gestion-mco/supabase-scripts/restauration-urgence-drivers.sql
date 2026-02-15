-- ============================================================================
-- RESTAURATION URGENTE : VÉRIFIER ET RESTAURER LES CHAUFFEURS
-- ============================================================================
-- Ce script vérifie si les données existent et les restaure si nécessaire
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : VÉRIFICATION BRUTE (sans RLS)
-- ============================================================================

-- Compter TOUS les chauffeurs (même ceux qui ne devraient pas être visibles)
SELECT 
  'VÉRIFICATION BRUTE' as etape,
  COUNT(*) as total_chauffeurs_en_base
FROM drivers;

-- Si le résultat est 0, les chauffeurs ont été supprimés
-- Si le résultat > 0, ils existent mais ne sont pas visibles (problème RLS)

-- ============================================================================
-- ÉTAPE 2 : VÉRIFIER LES ORGANISATIONS
-- ============================================================================

SELECT 
  'ORGANISATIONS DISPONIBLES' as etape,
  id,
  name,
  created_at
FROM organizations
ORDER BY created_at DESC;

-- ============================================================================
-- ÉTAPE 3 : DÉSACTIVER TEMPORAIREMENT RLS POUR DIAGNOSTIC
-- ============================================================================

-- ATTENTION : Ceci désactive RLS temporairement pour voir les données
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- Maintenant, vérifiez à nouveau :
SELECT 
  'APRÈS DÉSACTIVATION RLS' as etape,
  COUNT(*) as total_chauffeurs,
  COUNT(DISTINCT organization_id) as organisations
FROM drivers;

-- Lister tous les chauffeurs
SELECT 
  id,
  nom,
  prenom,
  email,
  tel,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC;

-- ============================================================================
-- ÉTAPE 4 : RESTAURER LES POLITIQUES RLS PERMISSIVES
-- ============================================================================

-- Réactiver RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Access drivers" ON drivers;
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;

-- Créer une politique ULTRA-PERMISSIVE (temporaire pour récupération)
CREATE POLICY "TEMP_ALLOW_ALL_AUTHENTICATED"
  ON drivers
  FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================================================
-- ÉTAPE 5 : VÉRIFICATION FINALE
-- ============================================================================

-- Vérifier que les chauffeurs sont maintenant visibles
SELECT 
  'VÉRIFICATION FINALE' as etape,
  COUNT(*) as chauffeurs_visibles,
  COUNT(DISTINCT organization_id) as organisations_visibles
FROM drivers;

-- Lister les chauffeurs visibles
SELECT 
  id,
  nom,
  prenom,
  email,
  organization_id,
  created_at
FROM drivers
ORDER BY created_at DESC
LIMIT 20;

-- ============================================================================
-- ÉTAPE 6 : CORRIGER LES organization_id MANQUANTS
-- ============================================================================

DO $$
DECLARE
  first_org_id UUID;
  drivers_sans_org INTEGER;
BEGIN
  -- Récupérer la première organisation
  SELECT id INTO first_org_id
  FROM organizations
  ORDER BY created_at ASC
  LIMIT 1;
  
  IF first_org_id IS NOT NULL THEN
    -- Compter les chauffeurs sans organisation
    SELECT COUNT(*) INTO drivers_sans_org
    FROM drivers
    WHERE organization_id IS NULL;
    
    -- Assigner les chauffeurs sans org à la première organisation
    IF drivers_sans_org > 0 THEN
      UPDATE drivers
      SET organization_id = first_org_id
      WHERE organization_id IS NULL;
      
      RAISE NOTICE '✅ % chauffeur(s) assigné(s) à l''organisation %', drivers_sans_org, first_org_id;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- RÉSUMÉ FINAL
-- ============================================================================

SELECT 
  'RÉSUMÉ FINAL' as etape,
  (SELECT COUNT(*) FROM drivers) as total_chauffeurs,
  (SELECT COUNT(DISTINCT organization_id) FROM drivers) as organisations_utilisees,
  (SELECT COUNT(*) FROM drivers WHERE organization_id IS NULL) as chauffeurs_sans_org;

-- ============================================================================
-- IMPORTANT : Après vérification, vous pouvez remplacer la politique
-- TEMP_ALLOW_ALL_AUTHENTICATED par des politiques plus restrictives
-- ============================================================================
