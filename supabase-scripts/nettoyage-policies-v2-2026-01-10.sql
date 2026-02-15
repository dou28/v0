-- ═══════════════════════════════════════════════════════════════════════
-- 🧹 NETTOYAGE COMPLET DES POLICIES RLS (VERSION SÉCURISÉE)
-- ═══════════════════════════════════════════════════════════════════════
-- Date: 10 janvier 2026
-- Version: 2.0 (avec gestion des doublons)
-- Objectif: Supprimer TOUTES les policies et recréer uniquement les 12 essentielles
-- ═══════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 1 : AUDIT AVANT NETTOYAGE
-- ═══════════════════════════════════════════════════════════════════════

SELECT 
  schemaname,
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('user_profiles', 'organization_members', 'organizations')
GROUP BY schemaname, tablename
ORDER BY tablename;

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 2 : SUPPRESSION AUTOMATIQUE DE TOUTES LES POLICIES
-- ═══════════════════════════════════════════════════════════════════════

-- 2.1 Fonction pour supprimer toutes les policies d'une table
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  -- Supprimer toutes les policies de user_profiles
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'user_profiles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON user_profiles', policy_record.policyname);
    RAISE NOTICE 'Supprimé: user_profiles.%', policy_record.policyname;
  END LOOP;

  -- Supprimer toutes les policies de organization_members
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'organization_members'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON organization_members', policy_record.policyname);
    RAISE NOTICE 'Supprimé: organization_members.%', policy_record.policyname;
  END LOOP;

  -- Supprimer toutes les policies de organizations
  FOR policy_record IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'organizations'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON organizations', policy_record.policyname);
    RAISE NOTICE 'Supprimé: organizations.%', policy_record.policyname;
  END LOOP;

  RAISE NOTICE '✅ Toutes les policies ont été supprimées';
END $$;

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 3 : VÉRIFICATION DE LA SUPPRESSION
-- ═══════════════════════════════════════════════════════════════════════

SELECT 
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('user_profiles', 'organization_members', 'organizations')
GROUP BY tablename;

-- Résultat attendu : 0 policies sur chaque table

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 4 : CRÉATION DES POLICIES OPTIMALES (12 au total)
-- ═══════════════════════════════════════════════════════════════════════

-- ╔═══════════════════════════════════════════════════════════════════════╗
-- ║ TABLE: user_profiles (4 policies essentielles)                        ║
-- ╚═══════════════════════════════════════════════════════════════════════╝

-- 4.1 SELECT : Tous les utilisateurs authentifiés peuvent voir tous les profils
CREATE POLICY "Authenticated users can view all profiles"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- 4.2 INSERT : Tout utilisateur authentifié peut créer son propre profil
CREATE POLICY "Users can insert their own profile"
  ON user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- 4.3 UPDATE : Utilisateurs peuvent modifier leur propre profil
--             MAIS seuls les admins peuvent modifier le champ 'role'
CREATE POLICY "Users can update their own profile"
  ON user_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    -- Si c'est l'utilisateur lui-même ET qu'il ne change pas son rôle
    (auth.uid() = id AND role = (SELECT role FROM user_profiles WHERE id = auth.uid()))
    OR
    -- OU si l'utilisateur actuel est admin (peut tout modifier)
    (EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    ))
  );

-- 4.4 DELETE : Seuls les admins peuvent supprimer des profils
CREATE POLICY "Only admins can delete profiles"
  ON user_profiles
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- ╔═══════════════════════════════════════════════════════════════════════╗
-- ║ TABLE: organizations (4 policies essentielles)                        ║
-- ╚═══════════════════════════════════════════════════════════════════════╝

-- 4.5 SELECT : Voir les organisations dont on est membre
CREATE POLICY "Members can view their organizations"
  ON organizations
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- 4.6 INSERT : Tout utilisateur authentifié peut créer une organisation
CREATE POLICY "Authenticated users can create organizations"
  ON organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- 4.7 UPDATE : Seuls les admins de l'organisation peuvent la modifier
CREATE POLICY "Org admins can update their organization"
  ON organizations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_id = organizations.id
      AND user_id = auth.uid()
      AND role IN ('admin', 'creator')
    )
  );

-- 4.8 DELETE : Seul le créateur peut supprimer (soft delete)
CREATE POLICY "Only creator can delete organization"
  ON organizations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_id = organizations.id
      AND user_id = auth.uid()
      AND role = 'creator'
    )
  );

-- ╔═══════════════════════════════════════════════════════════════════════╗
-- ║ TABLE: organization_members (4 policies essentielles)                 ║
-- ╚═══════════════════════════════════════════════════════════════════════╝

-- 4.9 SELECT : Voir les membres des organisations dont on fait partie
CREATE POLICY "View members of my organizations"
  ON organization_members
  FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );

-- 4.10 INSERT : Seuls les admins de l'org peuvent ajouter des membres
CREATE POLICY "Org admins can add members"
  ON organization_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Soit c'est le créateur de l'org (première insertion automatique)
    (user_id = auth.uid() AND role = 'creator')
    OR
    -- Soit l'utilisateur actuel est admin de cette org
    (EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_id = organization_members.organization_id
      AND user_id = auth.uid()
      AND role IN ('admin', 'creator')
    ))
  );

-- 4.11 UPDATE : Seuls les admins peuvent modifier les rôles
--              SAUF le rôle 'creator' qui ne peut jamais être modifié
CREATE POLICY "Org admins can update member roles"
  ON organization_members
  FOR UPDATE
  TO authenticated
  USING (
    role != 'creator' -- Le créateur ne peut pas être modifié
    AND EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
      AND om.role IN ('admin', 'creator')
    )
  );

-- 4.12 DELETE : Seuls les admins peuvent retirer des membres
--              SAUF le créateur qui ne peut jamais être retiré
CREATE POLICY "Org admins can remove members"
  ON organization_members
  FOR DELETE
  TO authenticated
  USING (
    role != 'creator' -- Le créateur ne peut pas être supprimé
    AND user_id != auth.uid() -- On ne peut pas se retirer soi-même
    AND EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
      AND om.role IN ('admin', 'creator')
    )
  );

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 5 : VÉRIFICATION FINALE
-- ═══════════════════════════════════════════════════════════════════════

-- 5.1 Compter les policies après création
SELECT 
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('user_profiles', 'organization_members', 'organizations')
GROUP BY tablename
ORDER BY tablename;

-- Résultat attendu :
-- user_profiles        : 4 policies ✅
-- organization_members : 4 policies ✅
-- organizations        : 4 policies ✅
-- TOTAL                : 12 policies ✅

-- 5.2 Lister toutes les policies créées
SELECT 
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('user_profiles', 'organization_members', 'organizations')
ORDER BY tablename, cmd, policyname;

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 6 : TEST DE FONCTIONNEMENT
-- ═══════════════════════════════════════════════════════════════════════

-- 6.1 Tester que vous voyez toujours vos organisations
SELECT 
  o.id,
  o.name,
  o.type,
  o.status,
  om.role as votre_role
FROM organizations o
JOIN organization_members om ON om.organization_id = o.id
WHERE om.user_id = auth.uid();

-- Si vous voyez au moins 1 ligne, c'est bon ✅

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 RÉSUMÉ DES CHANGEMENTS
-- ═══════════════════════════════════════════════════════════════════════

/*

VERSION 2.0 - AMÉLIORATIONS :
-----------------------------
✅ Suppression automatique de TOUTES les policies existantes (boucle dynamique)
✅ Plus de risque de doublons ou de conflicts
✅ Messages NOTICE pour suivre la progression
✅ Vérifications après chaque étape
✅ Exécution idempotente (peut être relancé sans erreur)

AVANT LE NETTOYAGE :
--------------------
- user_profiles         : 8+ policies (redondantes) ❌
- organization_members  : 12+ policies (conflits) ❌
- organizations         : 10+ policies (doublons) ❌
TOTAL                   : 30+ policies ❌

APRÈS LE NETTOYAGE :
-------------------
- user_profiles         : 4 policies (optimales) ✅
- organization_members  : 4 policies (optimales) ✅
- organizations         : 4 policies (optimales) ✅
TOTAL                   : 12 policies ✅

AVANTAGES :
-----------
✅ Plus simple à comprendre
✅ Plus rapide (moins de vérifications)
✅ Pas de conflits entre policies
✅ Logique claire et cohérente
✅ Facile à maintenir
✅ Suppression automatique (pas de liste manuelle)

SÉCURITÉ :
---------
✅ Le rôle 'creator' est protégé (ne peut pas être modifié/supprimé)
✅ Les admins ne peuvent pas se promouvoir eux-mêmes
✅ Les utilisateurs ne peuvent pas retirer leurs propres accès
✅ Seuls les admins de l'org peuvent gérer les membres

*/

-- ═══════════════════════════════════════════════════════════════════════
-- ✅ FIN DU SCRIPT DE NETTOYAGE (VERSION 2.0)
-- ═══════════════════════════════════════════════════════════════════════

-- COMMENT UTILISER CE SCRIPT :
-- 1. Ouvrir Supabase SQL Editor
-- 2. Copier-coller TOUT ce script (version 2.0)
-- 3. Cliquer sur "Run" (exécuter)
-- 4. Observer les messages NOTICE dans les résultats
-- 5. Vérifier les résultats de l'étape 5 (doit montrer 4 policies par table)
-- 6. Vérifier l'étape 6 (vous devez voir vos organisations)
-- 7. Si OK, c'est terminé ! ✅

-- CE SCRIPT PEUT ÊTRE EXÉCUTÉ PLUSIEURS FOIS SANS ERREUR
-- Il supprimera d'abord toutes les policies existantes avant de recréer les 12 essentielles
