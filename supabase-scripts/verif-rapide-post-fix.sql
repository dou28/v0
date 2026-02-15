-- ═══════════════════════════════════════════════════════════════════════
-- 🔍 VÉRIFICATION RAPIDE APRÈS CORRECTION RÉCURSION
-- ═══════════════════════════════════════════════════════════════════════

-- ÉTAPE 1 : Vérifier vos liens organization_members
SELECT COUNT(*) as nb_liens
FROM organization_members
WHERE user_id = auth.uid();

-- Résultat attendu : Au moins 1
-- Si 0 → Exécuter la réparation

-- ÉTAPE 2 : Détail de vos organisations
SELECT 
  om.role,
  o.id,
  o.name,
  o.type,
  o.is_deleted
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = auth.uid();

-- Résultat attendu : Liste de vos organisations
-- Si aucune ligne → Exécuter reparation-auto-orgs.sql OPTION 3
