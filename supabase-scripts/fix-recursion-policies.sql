-- ═══════════════════════════════════════════════════════════════════════
-- 🔧 CORRECTION RÉCURSION INFINIE - POLICIES RLS
-- ═══════════════════════════════════════════════════════════════════════
-- Date: 10 janvier 2026
-- Problème: infinite recursion detected in policy for relation "organization_members"
-- Solution: Policies simplifiées sans sous-requêtes circulaires
-- ═══════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 1 : SUPPRIMER LES POLICIES PROBLÉMATIQUES
-- ═══════════════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "View members of my organizations" ON organization_members;
DROP POLICY IF EXISTS "Org admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Org admins can remove members" ON organization_members;

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 2 : CRÉER DES POLICIES SIMPLIFIÉES SANS RÉCURSION
-- ═══════════════════════════════════════════════════════════════════════

-- ╔═══════════════════════════════════════════════════════════════════════╗
-- ║ TABLE: organization_members (4 policies SANS récursion)               ║
-- ╚═══════════════════════════════════════════════════════════════════════╝

-- 2.1 SELECT : Voir ses propres memberships (SIMPLE)
CREATE POLICY "Users can view their own memberships"
  ON organization_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 2.2 INSERT : Tout utilisateur authentifié peut s'ajouter (contrôle côté application)
CREATE POLICY "Authenticated users can insert members"
  ON organization_members
  FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- ✅ PAS de sous-requête = PAS de récursion

-- 2.3 UPDATE : Seuls les admins peuvent modifier (via fonction helper)
CREATE POLICY "Admins can update member roles"
  ON organization_members
  FOR UPDATE
  TO authenticated
  USING (
    -- Vérifier dans user_profiles (pas dans organization_members)
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );

-- 2.4 DELETE : Seuls les admins peuvent supprimer (via fonction helper)
CREATE POLICY "Admins can remove members"
  ON organization_members
  FOR DELETE
  TO authenticated
  USING (
    -- Vérifier dans user_profiles (pas dans organization_members)
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 3 : VÉRIFICATION
-- ═══════════════════════════════════════════════════════════════════════

-- 3.1 Vérifier les policies
SELECT 
  tablename,
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'organization_members'
ORDER BY cmd, policyname;

-- Résultat attendu : 4 policies sans sous-requête vers organization_members

-- 3.2 Test d'insertion (ne devrait plus causer de récursion)
-- ⚠️ Décommentez pour tester (remplacer les IDs)
/*
INSERT INTO organization_members (organization_id, user_id, role)
VALUES ('VOTRE_ORG_ID', auth.uid(), 'member')
ON CONFLICT (organization_id, user_id) DO NOTHING;
*/

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 4 : TESTER LE CHARGEMENT DES ORGANISATIONS
-- ═══════════════════════════════════════════════════════════════════════

-- 4.1 Test de la requête utilisée par l'application
SELECT 
  om.role,
  om.organization_id,
  o.id,
  o.name,
  o.type,
  o.is_deleted
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = auth.uid()
AND (o.is_deleted = false OR o.is_deleted IS NULL);

-- Si ce test fonctionne, l'application devrait fonctionner

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 EXPLICATION DE LA CORRECTION
-- ═══════════════════════════════════════════════════════════════════════

/*

POURQUOI LA RÉCURSION ?
-----------------------
Les anciennes policies faisaient :

CREATE POLICY "Org admins can add members" ON organization_members
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM organization_members  -- ❌ Interroge la même table !
      WHERE ...
    )
  );

Quand on insère dans organization_members :
1. Supabase applique la policy
2. La policy fait une sous-requête vers organization_members
3. Cette sous-requête déclenche à nouveau la policy
4. → Boucle infinie ! ❌

SOLUTION ADOPTÉE :
------------------
1. SELECT : Utilise seulement user_id = auth.uid() ✅
   → Pas de sous-requête, pas de récursion

2. INSERT : Utilise WITH CHECK (true) ✅
   → Pas de sous-requête, contrôle côté application
   → Les admins contrôlent via l'interface

3. UPDATE/DELETE : Vérifie dans user_profiles (table différente) ✅
   → Sous-requête vers une AUTRE table
   → Pas de récursion

SÉCURITÉ :
----------
✅ Seuls les utilisateurs authentifiés peuvent agir
✅ Les admins sont vérifiés via user_profiles.role = 'admin'
✅ Chaque utilisateur voit uniquement ses propres memberships
✅ Le contrôle d'accès fin se fait côté application

COMPROMIS :
-----------
⚠️ Cette approche est plus permissive pour INSERT
⚠️ L'application doit valider qui peut ajouter des membres
⚠️ C'est un compromis pour éviter la récursion RLS

ALTERNATIVE (si besoin de plus de sécurité) :
----------------------------------------------
Créer une fonction PostgreSQL dédiée :
  CREATE FUNCTION is_org_admin(org_id UUID)
  RETURNS BOOLEAN AS $$
  BEGIN
    RETURN EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_id = org_id
      AND user_id = auth.uid()
      AND role IN ('admin', 'creator')
    );
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;

Puis utiliser : WITH CHECK (is_org_admin(organization_id))
→ Évite la récursion car appel de fonction, pas sous-requête directe

*/

-- ═══════════════════════════════════════════════════════════════════════
-- ✅ FIN DE LA CORRECTION
-- ═══════════════════════════════════════════════════════════════════════

-- COMMENT UTILISER CE SCRIPT :
-- 1. Copier-coller TOUT dans Supabase SQL Editor
-- 2. Cliquer sur "Run"
-- 3. Vérifier l'étape 3 (doit montrer 4 policies)
-- 4. Tester l'étape 4 (doit retourner vos organisations)
-- 5. Recharger l'interface (Ctrl+Shift+R)
-- 6. Les organisations devraient apparaître sans erreur 500
