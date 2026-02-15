-- ═══════════════════════════════════════════════════════════════════════
-- 🔧 RÉPARATION AUTOMATIQUE DES ORGANISATIONS
-- ═══════════════════════════════════════════════════════════════════════
-- Date: 10 janvier 2026
-- ⚠️ EXÉCUTER UNIQUEMENT APRÈS LE DIAGNOSTIC
-- ═══════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════
-- OPTION 1 : RE-LIER AUTOMATIQUEMENT VOS ORGANISATIONS
-- ═══════════════════════════════════════════════════════════════════════

-- Cette option re-crée les liens pour TOUTES vos organisations

DO $$
DECLARE
  v_org RECORD;
  v_count INT := 0;
BEGIN
  -- Pour chaque organisation que vous avez créée
  FOR v_org IN 
    SELECT o.id, o.name 
    FROM organizations o
    WHERE o.created_by = auth.uid()
    AND o.is_deleted = false
  LOOP
    -- Insérer le lien (ignorer si existe déjà)
    INSERT INTO organization_members (organization_id, user_id, role)
    VALUES (v_org.id, auth.uid(), 'creator')
    ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    v_count := v_count + 1;
    RAISE NOTICE '✅ Lien créé: %', v_org.name;
  END LOOP;
  
  RAISE NOTICE '📊 Total: % organisation(s) reliée(s)', v_count;
END $$;

-- ═══════════════════════════════════════════════════════════════════════
-- OPTION 2 : RESTAURER LES ORGANISATIONS SUPPRIMÉES
-- ═══════════════════════════════════════════════════════════════════════

-- Cette option restaure les organisations marquées is_deleted = true

DO $$
DECLARE
  v_count INT;
BEGIN
  -- Restaurer toutes vos organisations supprimées
  UPDATE organizations
  SET is_deleted = false
  WHERE created_by = auth.uid()
  AND is_deleted = true;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RAISE NOTICE '♻️ % organisation(s) restaurée(s)', v_count;
END $$;

-- ═══════════════════════════════════════════════════════════════════════
-- OPTION 3 : SOLUTION COMPLÈTE (OPTION 1 + OPTION 2)
-- ═══════════════════════════════════════════════════════════════════════

-- Cette option combine restauration + re-liaison

DO $$
DECLARE
  v_org RECORD;
  v_restored INT := 0;
  v_linked INT := 0;
BEGIN
  -- 1. Restaurer les organisations supprimées
  UPDATE organizations
  SET is_deleted = false
  WHERE created_by = auth.uid()
  AND is_deleted = true;
  
  GET DIAGNOSTICS v_restored = ROW_COUNT;
  RAISE NOTICE '♻️ % organisation(s) restaurée(s)', v_restored;
  
  -- 2. Re-lier toutes vos organisations
  FOR v_org IN 
    SELECT o.id, o.name 
    FROM organizations o
    WHERE o.created_by = auth.uid()
    AND o.is_deleted = false
  LOOP
    INSERT INTO organization_members (organization_id, user_id, role)
    VALUES (v_org.id, auth.uid(), 'creator')
    ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    v_linked := v_linked + 1;
    RAISE NOTICE '✅ Lien créé: %', v_org.name;
  END LOOP;
  
  RAISE NOTICE '📊 RÉSUMÉ: % restaurées, % reliées', v_restored, v_linked;
END $$;

-- ═══════════════════════════════════════════════════════════════════════
-- VÉRIFICATION APRÈS RÉPARATION
-- ═══════════════════════════════════════════════════════════════════════

-- Vérifier que tout est OK
SELECT 
  o.id,
  o.name,
  o.type,
  om.role,
  om.created_at as lien_cree_le
FROM organizations o
JOIN organization_members om ON om.organization_id = o.id
WHERE om.user_id = auth.uid()
AND o.is_deleted = false
ORDER BY o.created_at DESC;

-- Résultat attendu : Toutes vos organisations avec un rôle 'creator'

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 RÉSUMÉ
-- ═══════════════════════════════════════════════════════════════════════

/*

QUELLE OPTION CHOISIR ?
-----------------------

OPTION 1 : Re-lier automatiquement
→ Si diagnostic montre : organisations existent, mais 0 lien
→ Exécution rapide (< 1 seconde)
→ Sans risque (ON CONFLICT DO NOTHING)

OPTION 2 : Restaurer les organisations supprimées
→ Si diagnostic montre : organisations marquées is_deleted = true
→ Restaure les organisations "soft deleted"

OPTION 3 : Solution complète (RECOMMANDÉ)
→ Si vous n'êtes pas sûr du problème exact
→ Combine OPTION 1 + OPTION 2
→ Solution la plus sûre et complète
→ Exécution : < 2 secondes

APRÈS L'EXÉCUTION :
-------------------
1. Recharger l'interface (Ctrl+Shift+R)
2. Vos organisations devraient réapparaître
3. Vérifier dans la console : "✅ Organisations chargées: X"

SI ÇA NE FONCTIONNE TOUJOURS PAS :
-----------------------------------
→ Me communiquer les résultats du diagnostic
→ Vérifier que RLS est bien activé
→ Vérifier les policies avec :
   SELECT * FROM pg_policies WHERE tablename = 'organizations';

*/

-- ═══════════════════════════════════════════════════════════════════════
-- ✅ FIN DU SCRIPT DE RÉPARATION
-- ═══════════════════════════════════════════════════════════════════════
