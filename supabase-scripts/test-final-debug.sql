-- ═══════════════════════════════════════════════════════════════════════
-- 🔍 TEST FINAL - SIMULATION EXACTE DE L'APPLICATION
-- ═══════════════════════════════════════════════════════════════════════

-- TEST 1 : Vérifier vos organisations avec votre email
SELECT 
  '=== VOS ORGANISATIONS ===' as section,
  om.organization_id,
  om.user_id,
  om.role,
  o.name as organisation,
  o.type,
  o.is_deleted
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
JOIN auth.users u ON u.id = om.user_id
WHERE u.email = 'duncan.cordier1@gmail.com'
ORDER BY o.name;

-- TEST 2 : Simulation de la requête App.tsx (avec user_id réel)
-- ⚠️ Remplacer 'VOTRE_USER_ID' par le user_id du TEST 1
SELECT 
  '=== SIMULATION APP.TSX ===' as section,
  om.role,
  om.organization_id,
  o.id,
  o.name,
  o.type,
  o.is_deleted
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = 'aa97b25c-842f-4947-af0a-ffa9bfa32159'  -- ⚠️ User ID de l'erreur
AND (o.is_deleted = false OR o.is_deleted IS NULL);

-- TEST 3 : Vérifier la policy active
SELECT 
  '=== POLICIES ACTIVES ===' as section,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'organization_members'
ORDER BY cmd, policyname;

-- ═══════════════════════════════════════════════════════════════════════
-- INTERPRÉTATION DES RÉSULTATS
-- ═══════════════════════════════════════════════════════════════════════

/*

TEST 1 : VOS ORGANISATIONS
--------------------------
✅ Si vous voyez 1+ ligne → Vos organisations existent
❌ Si 0 ligne → Problème de données

TEST 2 : SIMULATION APP.TSX
----------------------------
✅ Si vous voyez 1+ ligne → La requête fonctionne
❌ Si 0 ligne → La policy bloque

TEST 3 : POLICIES ACTIVES
--------------------------
✅ Si vous voyez "Temporary - Allow all authenticated to view" → OK
❌ Si vous voyez "Users can view their own memberships" → Policy restrictive active

SI TEST 1 = OK MAIS TEST 2 = 0 :
---------------------------------
→ La policy bloque malgré tout
→ Exécuter la commande ci-dessous

*/

-- ═══════════════════════════════════════════════════════════════════════
-- SI LA POLICY BLOQUE ENCORE : DÉSACTIVER TEMPORAIREMENT RLS
-- ═══════════════════════════════════════════════════════════════════════

-- ⚠️ DÉCOMMENTER UNIQUEMENT SI NÉCESSAIRE
/*
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;
*/

-- Après avoir désactivé RLS, re-tester :
-- - Se reconnecter à l'application
-- - Les organisations devraient apparaître
-- - Une fois que ça fonctionne, nous reconfigurerons RLS correctement
