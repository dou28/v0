-- ============================================================================
-- CORRECTION : CHAUFFEURS ORPHELINS (organization_id invalide)
-- ============================================================================
-- Ce script détecte et corrige les chauffeurs avec un organization_id
-- qui ne correspond à aucune organisation existante
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : DIAGNOSTIC - Détecter les chauffeurs orphelins
-- ============================================================================

-- Compter les chauffeurs avec un organization_id invalide
SELECT 
  'CHAUFFEURS ORPHELINS' as type,
  COUNT(*) as nombre,
  STRING_AGG(d.id::text || ' (' || COALESCE(d.nom, '') || ' ' || COALESCE(d.prenom, '') || ')', ', ') as liste_ids
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
WHERE d.organization_id IS NOT NULL 
  AND o.id IS NULL;

-- Lister tous les chauffeurs avec leur statut d'organisation
SELECT 
  d.id,
  d.nom,
  d.prenom,
  d.organization_id,
  CASE 
    WHEN d.organization_id IS NULL THEN '❌ NULL'
    WHEN o.id IS NULL THEN '❌ ORPHELIN (organisation inexistante)'
    ELSE '✅ VALIDE'
  END as statut_organisation,
  o.name as nom_organisation
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id
ORDER BY 
  CASE 
    WHEN d.organization_id IS NULL THEN 1
    WHEN o.id IS NULL THEN 2
    ELSE 3
  END,
  d.created_at DESC;

-- ============================================================================
-- ÉTAPE 2 : CORRECTION - Assigner les chauffeurs orphelins
-- ============================================================================

DO $$
DECLARE
  first_org_id UUID;
  drivers_orphelins INTEGER;
  drivers_sans_org INTEGER;
BEGIN
  -- Récupérer la première organisation valide
  SELECT id INTO first_org_id
  FROM organizations
  ORDER BY created_at ASC
  LIMIT 1;
  
  -- Compter les chauffeurs orphelins (organization_id invalide)
  SELECT COUNT(*) INTO drivers_orphelins
  FROM drivers d
  LEFT JOIN organizations o ON d.organization_id = o.id
  WHERE d.organization_id IS NOT NULL 
    AND o.id IS NULL;
  
  -- Compter les chauffeurs sans organization_id
  SELECT COUNT(*) INTO drivers_sans_org
  FROM drivers
  WHERE organization_id IS NULL;
  
  -- Si on a trouvé une organisation
  IF first_org_id IS NOT NULL THEN
    -- Corriger les chauffeurs orphelins (organization_id invalide)
    IF drivers_orphelins > 0 THEN
      UPDATE drivers d
      SET organization_id = first_org_id
      WHERE d.organization_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM organizations o WHERE o.id = d.organization_id
        );
      
      RAISE NOTICE '✅ % chauffeur(s) orphelin(s) assigné(s) à l''organisation %', drivers_orphelins, first_org_id;
    ELSE
      RAISE NOTICE 'ℹ️ Aucun chauffeur orphelin trouvé';
    END IF;
    
    -- Corriger les chauffeurs sans organization_id
    IF drivers_sans_org > 0 THEN
      UPDATE drivers
      SET organization_id = first_org_id
      WHERE organization_id IS NULL;
      
      RAISE NOTICE '✅ % chauffeur(s) sans organization_id assigné(s) à l''organisation %', drivers_sans_org, first_org_id;
    ELSE
      RAISE NOTICE 'ℹ️ Aucun chauffeur sans organization_id trouvé';
    END IF;
  ELSE
    RAISE WARNING '⚠️ Aucune organisation trouvée dans la base de données';
  END IF;
END $$;

-- ============================================================================
-- ÉTAPE 3 : VÉRIFICATION FINALE
-- ============================================================================

-- Vérifier qu'il n'y a plus de chauffeurs orphelins
SELECT 
  'VERIFICATION FINALE' as etape,
  COUNT(*) as total_chauffeurs,
  COUNT(DISTINCT organization_id) as organisations_utilisees,
  COUNT(CASE WHEN organization_id IS NULL THEN 1 END) as chauffeurs_sans_org,
  COUNT(CASE WHEN o.id IS NULL AND d.organization_id IS NOT NULL THEN 1 END) as chauffeurs_orphelins
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id;

-- Lister les chauffeurs par organisation (après correction)
SELECT 
  o.name as organisation,
  COUNT(d.id) as nombre_chauffeurs,
  STRING_AGG(d.nom || ' ' || d.prenom, ', ') as noms_chauffeurs
FROM organizations o
LEFT JOIN drivers d ON d.organization_id = o.id
GROUP BY o.id, o.name
ORDER BY nombre_chauffeurs DESC;

-- ============================================================================
-- FIN DU SCRIPT
-- ============================================================================
-- ✅ Tous les chauffeurs ont maintenant un organization_id valide
-- ============================================================================
