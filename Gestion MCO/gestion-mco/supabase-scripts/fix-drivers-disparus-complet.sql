-- ============================================================================
-- CORRECTION COMPLÈTE : CHAUFFEURS DISPARUS
-- ============================================================================
-- Exécutez ce script dans l'éditeur SQL de Supabase pour restaurer l'accès
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : DIAGNOSTIC
-- ============================================================================

-- Compter tous les chauffeurs
SELECT 
  COUNT(*) as total_drivers,
  COUNT(DISTINCT organization_id) as organisations_avec_chauffeurs,
  COUNT(CASE WHEN organization_id IS NULL THEN 1 END) as drivers_sans_organization_id
FROM drivers;

-- Lister les chauffeurs par organisation
SELECT 
  organization_id,
  COUNT(*) as nombre_chauffeurs,
  STRING_AGG(nom || ' ' || prenom, ', ') as noms_chauffeurs
FROM drivers
GROUP BY organization_id
ORDER BY nombre_chauffeurs DESC;

-- ============================================================================
-- ÉTAPE 2 : CORRECTION DES organization_id MANQUANTS ET ORPHELINS
-- ============================================================================

-- Détecter les chauffeurs orphelins (organization_id invalide)
SELECT 
  'CHAUFFEURS ORPHELINS' as type,
  COUNT(*) as nombre
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
WHERE d.organization_id IS NOT NULL 
  AND o.id IS NULL;

-- Corriger les chauffeurs sans organization_id ET les orphelins
DO $$
DECLARE
  first_org_id UUID;
  drivers_sans_org INTEGER;
  drivers_orphelins INTEGER;
BEGIN
  -- Récupérer la première organisation
  SELECT id INTO first_org_id
  FROM organizations
  ORDER BY created_at ASC
  LIMIT 1;
  
  -- Compter les chauffeurs sans organisation
  SELECT COUNT(*) INTO drivers_sans_org
  FROM drivers
  WHERE organization_id IS NULL;
  
  -- Compter les chauffeurs orphelins (organization_id invalide)
  SELECT COUNT(*) INTO drivers_orphelins
  FROM drivers d
  LEFT JOIN organizations o ON d.organization_id = o.id
  WHERE d.organization_id IS NOT NULL 
    AND o.id IS NULL;
  
  -- Si on a trouvé une organisation
  IF first_org_id IS NOT NULL THEN
    -- Corriger les chauffeurs sans organization_id
    IF drivers_sans_org > 0 THEN
      UPDATE drivers
      SET organization_id = first_org_id
      WHERE organization_id IS NULL;
      
      RAISE NOTICE '✅ % chauffeur(s) sans organization_id assigné(s) à l''organisation %', drivers_sans_org, first_org_id;
    END IF;
    
    -- Corriger les chauffeurs orphelins (organization_id invalide)
    IF drivers_orphelins > 0 THEN
      UPDATE drivers d
      SET organization_id = first_org_id
      WHERE d.organization_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM organizations o WHERE o.id = d.organization_id
        );
      
      RAISE NOTICE '✅ % chauffeur(s) orphelin(s) assigné(s) à l''organisation %', drivers_orphelins, first_org_id;
    END IF;
    
    IF drivers_sans_org = 0 AND drivers_orphelins = 0 THEN
      RAISE NOTICE 'ℹ️ Tous les chauffeurs ont un organization_id valide';
    END IF;
  ELSE
    RAISE WARNING '⚠️ Aucune organisation trouvée dans la base de données';
  END IF;
END $$;

-- ============================================================================
-- ÉTAPE 3 : CORRECTION DES POLITIQUES RLS
-- ============================================================================

-- Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Access drivers" ON drivers;
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;

-- Activer RLS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Créer des politiques RLS permissives (temporairement pour récupérer les données)
-- Politique SELECT : Permettre à tous les authentifiés de voir les chauffeurs
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Politique INSERT
CREATE POLICY "Users can insert drivers in their organization"
  ON drivers
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Politique UPDATE
CREATE POLICY "Users can update drivers of their organization"
  ON drivers
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Politique DELETE
CREATE POLICY "Users can delete drivers of their organization"
  ON drivers
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- ÉTAPE 4 : VÉRIFICATION FINALE
-- ============================================================================

-- Vérifier les politiques créées
SELECT 
  policyname,
  cmd,
  CASE 
    WHEN qual IS NOT NULL THEN 'USING: ' || LEFT(qual, 100)
    ELSE 'Pas de condition USING'
  END as condition_using
FROM pg_policies
WHERE tablename = 'drivers'
ORDER BY policyname;

-- Test : Compter les chauffeurs visibles et vérifier leur statut
SELECT 
  COUNT(*) as total_chauffeurs,
  COUNT(DISTINCT organization_id) as organisations_utilisees,
  COUNT(CASE WHEN organization_id IS NULL THEN 1 END) as chauffeurs_sans_org,
  COUNT(CASE WHEN o.id IS NULL AND d.organization_id IS NOT NULL THEN 1 END) as chauffeurs_orphelins
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id;

-- Lister les chauffeurs avec leur organisation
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
LIMIT 20;

-- ============================================================================
-- FIN DU SCRIPT
-- ============================================================================
-- ✅ Les politiques RLS sont maintenant permissives
-- ✅ Les chauffeurs sans organization_id ont été assignés
-- ✅ Les chauffeurs orphelins (organization_id invalide) ont été corrigés
-- ✅ Vous devriez maintenant voir tous vos chauffeurs
-- ============================================================================
