-- ✅ RESTAURATION AUTOMATIQUE DU NOM "Marchand & CO"
-- Script qui trouve et corrige automatiquement le nom

DO $$
DECLARE
  v_org_id uuid;
  v_current_name text;
BEGIN
  -- Trouver l'organisation qui a été renommée par erreur
  -- (Celle qui contient "gcmt" ou qui appartient à l'utilisateur Duncan)
  SELECT id, name INTO v_org_id, v_current_name
  FROM organizations
  WHERE name ILIKE '%gcmt%' 
     OR created_by IN (
       SELECT id FROM auth.users WHERE email ILIKE '%duncan%'
     )
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_org_id IS NULL THEN
    RAISE NOTICE '❌ Aucune organisation à corriger trouvée';
  ELSE
    RAISE NOTICE '📋 Organisation trouvée:';
    RAISE NOTICE '   ID: %', v_org_id;
    RAISE NOTICE '   Nom actuel: %', v_current_name;
    
    -- Restaurer le nom correct
    UPDATE organizations
    SET name = 'Marchand & CO'
    WHERE id = v_org_id;
    
    RAISE NOTICE '✅ Nom restauré à "Marchand & CO"';
  END IF;
END $$;

-- Vérification finale
SELECT 
  '✅ RÉSULTAT FINAL' as "Status",
  id,
  name as "Nom",
  type as "Type",
  created_at as "Créé le"
FROM organizations
WHERE name = 'Marchand & CO'
ORDER BY created_at DESC;
