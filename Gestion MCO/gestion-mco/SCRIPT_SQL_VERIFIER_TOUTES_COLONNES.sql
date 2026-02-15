-- ============================================
-- VÉRIFICATION COMPLÈTE DE TOUTES LES COLONNES
-- ============================================
-- Vérifier que TOUTES les colonnes demandées dans SELECT et INSERT existent
-- ============================================

-- Colonnes demandées dans SELECT (DataContext.tsx ligne 239)
-- id, vehicule_id, type, description, lieu, organization_id, created_at, cout, factures, pieces_changees

SELECT 
  'SELECT' as type_operation,
  c.column_name as colonne_demandee,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 406'
  END as statut,
  COALESCE(
    (SELECT 
      data_type || 
      CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
      CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as definition_complete
FROM (VALUES 
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees')
) AS c(column_name)
ORDER BY statut, column_name;

-- Colonnes utilisées dans INSERT (MaintenanceManager.tsx ligne 271-294)
-- organization_id, client_id, vehicule_id, type, date, kilometrage, description, lieu, 
-- pieces, cout, cout_total, factures, status, priority, prestations_json

SELECT 
  'INSERT' as type_operation,
  c.column_name as colonne_utilisee,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE - CAUSE ERREUR 400'
  END as statut,
  COALESCE(
    (SELECT 
      CASE 
        WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
          '⚠️ NOT NULL sans défaut - Le trigger DOIT la remplir'
        WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
          '✅ NOT NULL avec défaut: ' || column_default
        ELSE 
          '✅ Nullable'
      END
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'interventions' 
     AND column_name = c.column_name),
    'N/A'
  ) as contrainte
FROM (VALUES 
  ('organization_id'), ('client_id'), ('vehicule_id'), ('type'), ('date'),
  ('kilometrage'), ('description'), ('lieu'), ('pieces'), ('cout'),
  ('cout_total'), ('factures'), ('status'), ('priority'), ('prestations_json')
) AS c(column_name)
ORDER BY statut, column_name;

-- Vérifier les colonnes NOT NULL qui doivent être remplies par les triggers
SELECT 
  column_name,
  is_nullable,
  column_default,
  CASE 
    WHEN is_nullable = 'NO' AND column_default IS NULL THEN 
      '❌ PROBLÈME: NOT NULL sans défaut - Le trigger DOIT la remplir'
    WHEN is_nullable = 'NO' AND column_default IS NOT NULL THEN 
      '✅ OK: NOT NULL avec défaut'
    ELSE 
      '✅ OK: Nullable'
  END as diagnostic
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND is_nullable = 'NO'
ORDER BY column_name;
