-- 🚨 FIX URGENCE : RÉCURSION INFINIE organization_members
-- Ce script corrige IMMÉDIATEMENT le problème de récursion

-- ============================================
-- 1️⃣ DÉSACTIVER RLS TEMPORAIREMENT
-- ============================================

ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 2️⃣ SUPPRIMER TOUTES LES POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins can manage organization members" ON organization_members;
DROP POLICY IF EXISTS "Allow view organization members" ON organization_members;
DROP POLICY IF EXISTS "Users can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Managers can manage members" ON organization_members;
DROP POLICY IF EXISTS "Admin full access to organization members" ON organization_members;

-- Supprimer TOUTES les policies restantes (au cas où)
DO $$ 
DECLARE 
  r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'organization_members') 
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON organization_members';
    RAISE NOTICE 'Supprimé: %', r.policyname;
  END LOOP;
END $$;

-- ============================================
-- 3️⃣ CRÉER DES POLICIES SIMPLES ET NON-RÉCURSIVES
-- ============================================

-- POLICY 1 : SELECT - Admins voient tout
CREATE POLICY "Admins can view all members"
ON organization_members
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- POLICY 2 : SELECT - Users voient leurs propres memberships
CREATE POLICY "Users can view their own memberships"
ON organization_members
FOR SELECT
USING (user_id = auth.uid());

-- POLICY 3 : INSERT - Admins peuvent ajouter des membres
CREATE POLICY "Admins can add members"
ON organization_members
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- POLICY 4 : UPDATE - Admins peuvent modifier
CREATE POLICY "Admins can update members"
ON organization_members
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- POLICY 5 : DELETE - Admins peuvent supprimer
CREATE POLICY "Admins can delete members"
ON organization_members
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- ============================================
-- 4️⃣ RÉACTIVER RLS
-- ============================================

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 5️⃣ VÉRIFICATION
-- ============================================

-- Compter les policies
SELECT 
  '✅ POLICIES CRÉÉES' as resultat,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename = 'organization_members';

-- Lister les policies
SELECT 
  '📋 DÉTAIL POLICIES' as info,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'organization_members'
ORDER BY cmd, policyname;

-- Tester l'accès
SELECT 
  '✅ TEST ACCÈS' as test,
  COUNT(*) as nb_memberships_visibles
FROM organization_members;

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
DECLARE
  nb_policies INTEGER;
  nb_members INTEGER;
BEGIN
  SELECT COUNT(*) INTO nb_policies FROM pg_policies WHERE tablename = 'organization_members';
  SELECT COUNT(*) INTO nb_members FROM organization_members;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ RÉCURSION CORRIGÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Résultat :';
  RAISE NOTICE '   - % policies créées', nb_policies;
  RAISE NOTICE '   - % memberships dans la base', nb_members;
  RAISE NOTICE '';
  RAISE NOTICE '✅ Vous pouvez recharger l''application !';
  RAISE NOTICE '   Appuyez sur Ctrl+R dans votre navigateur';
  RAISE NOTICE '========================================';
END $$;
