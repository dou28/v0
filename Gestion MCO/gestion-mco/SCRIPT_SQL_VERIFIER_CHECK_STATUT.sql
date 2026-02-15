-- ============================================
-- VÉRIFIER LA CONTRAINTE CHECK SUR statut
-- ============================================
-- PROBLÈME : La valeur de statut ne respecte pas la contrainte CHECK
-- ============================================

-- Vérifier toutes les contraintes CHECK sur la table interventions
SELECT 
  tc.constraint_name,
  tc.constraint_type,
  cc.check_clause,
  CASE 
    WHEN cc.check_clause LIKE '%statut%' THEN '⚠️ Contrainte sur statut'
    WHEN cc.check_clause LIKE '%type%' THEN '⚠️ Contrainte sur type'
    ELSE 'Autre contrainte'
  END as type_contrainte
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc
  ON tc.constraint_name = cc.constraint_name
WHERE tc.table_schema = 'public'
  AND tc.table_name = 'interventions'
  AND tc.constraint_type = 'CHECK'
ORDER BY tc.constraint_name;

-- Vérifier les valeurs actuelles dans la table
SELECT 
  statut,
  COUNT(*) as nombre,
  'Valeurs existantes' as type
FROM public.interventions
GROUP BY statut
ORDER BY statut;

-- Vérifier la définition complète de la contrainte
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as definition_complete
FROM pg_constraint
WHERE conrelid = 'public.interventions'::regclass
  AND contype = 'c'
  AND conname LIKE '%statut%'
ORDER BY conname;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
