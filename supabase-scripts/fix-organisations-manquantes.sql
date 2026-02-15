-- =====================================================
-- DIAGNOSTIC ET CORRECTION - ORGANISATIONS MANQUANTES
-- Date: 10 Janvier 2026
-- =====================================================

-- =====================================================
-- ÉTAPE 1 : DIAGNOSTIC - Vérifier vos données
-- =====================================================

-- 1.1 Vérifier votre profil utilisateur
SELECT id, email, name, role 
FROM user_profiles 
WHERE email = 'VOTRE_EMAIL_ICI';
-- Remplacez 'VOTRE_EMAIL_ICI' par votre email (ex: duncan.cordier1@gmail.com)

-- 1.2 Vérifier toutes les organisations existantes
SELECT id, name, type, status, created_by 
FROM organizations 
WHERE is_deleted = false;

-- 1.3 Vérifier vos liens avec les organisations
SELECT 
  om.id,
  om.organization_id,
  o.name as organization_name,
  om.user_id,
  om.role,
  om.created_at
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id IN (
  SELECT id FROM user_profiles WHERE email = 'VOTRE_EMAIL_ICI'
);

-- =====================================================
-- ÉTAPE 2 : DÉSACTIVER TEMPORAIREMENT LES RLS
-- =====================================================

-- Cela permettra de voir toutes les données
ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

-- Maintenant rechargez l'application et vérifiez si les organisations apparaissent

-- =====================================================
-- ÉTAPE 3 : SI LES ORGANISATIONS APPARAISSENT
-- (Alors le problème vient des policies RLS)
-- =====================================================

-- 3.1 Supprimer TOUTES les policies existantes
DROP POLICY IF EXISTS "Anyone can read user profiles" ON user_profiles;
DROP POLICY IF EXISTS "Only admins can update user roles" ON user_profiles;
DROP POLICY IF EXISTS "Users cannot change their own role" ON user_profiles;
DROP POLICY IF EXISTS "Admins can create users" ON user_profiles;
DROP POLICY IF EXISTS "Members can view organization members" ON organization_members;
DROP POLICY IF EXISTS "Only org admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Only admins can add organization members" ON organization_members;
DROP POLICY IF EXISTS "Only admins can remove organization members" ON organization_members;

-- Supprimer aussi les policies sur organizations si elles existent
DROP POLICY IF EXISTS "Users can view their organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can create organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update organizations" ON organizations;

-- 3.2 Réactiver RLS avec des policies PERMISSIVES
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- 3.3 Policy : Tout le monde peut lire les organisations dont il est membre
CREATE POLICY "Users can view their organizations"
ON organizations
FOR SELECT
USING (
  id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- 3.4 Policy : Les membres peuvent voir qui fait partie de leurs organisations
CREATE POLICY "Users can view their org members"
ON organization_members
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- =====================================================
-- ÉTAPE 4 : SI LES ORGANISATIONS N'APPARAISSENT TOUJOURS PAS
-- (Alors les données sont manquantes)
-- =====================================================

-- 4.1 Créer une organisation de test
INSERT INTO organizations (name, type, status, is_deleted, created_by)
VALUES (
  'Mon Organisation Test',
  'entreprise',
  'active',
  false,
  (SELECT id FROM user_profiles WHERE email = 'VOTRE_EMAIL_ICI' LIMIT 1)
)
RETURNING *;

-- 4.2 Récupérer l'ID de l'organisation créée
SELECT id FROM organizations WHERE name = 'Mon Organisation Test';

-- 4.3 Vous lier à cette organisation en tant que créateur
-- ⚠️ VERSION AUTOMATIQUE (recommandée)
DO $$
DECLARE
  v_org_id UUID;
  v_user_id UUID;
BEGIN
  -- Récupérer l'ID de l'organisation créée
  SELECT id INTO v_org_id 
  FROM organizations 
  WHERE name = 'Mon Organisation Test'
  LIMIT 1;
  
  -- Récupérer votre user_id
  SELECT id INTO v_user_id 
  FROM user_profiles 
  WHERE email = 'VOTRE_EMAIL_ICI' 
  LIMIT 1;
  
  -- Insérer le lien
  INSERT INTO organization_members (organization_id, user_id, role)
  VALUES (v_org_id, v_user_id, 'creator');
  
  RAISE NOTICE 'Lien créé: Organisation % -> Utilisateur %', v_org_id, v_user_id;
END $$;

-- =====================================================
-- ÉTAPE 5 : VÉRIFICATION FINALE
-- =====================================================

-- 5.1 Vérifier que vous êtes bien lié à des organisations
SELECT 
  o.name as organisation,
  om.role as votre_role,
  o.status,
  om.created_at
FROM organization_members om
JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = (SELECT id FROM user_profiles WHERE email = 'VOTRE_EMAIL_ICI' LIMIT 1);

-- Résultat attendu : Au moins 1 ligne doit s'afficher

-- =====================================================
-- ÉTAPE 6 : SI VOUS AVIEZ DES ORGANISATIONS "MARCHAND & CO", etc.
-- =====================================================

-- 6.1 Trouver vos anciennes organisations
SELECT id, name 
FROM organizations 
WHERE created_by = (SELECT id FROM user_profiles WHERE email = 'VOTRE_EMAIL_ICI' LIMIT 1)
OR name ILIKE '%marchand%'
OR name ILIKE '%gcmt%';

-- 6.2 Vous re-lier à chacune (VERSION AUTOMATIQUE)
-- ⚠️ Cette requête va vous re-lier à TOUTES vos organisations anciennes
DO $$
DECLARE
  v_user_id UUID;
  v_org RECORD;
BEGIN
  -- Récupérer votre user_id
  SELECT id INTO v_user_id 
  FROM user_profiles 
  WHERE email = 'VOTRE_EMAIL_ICI' 
  LIMIT 1;
  
  -- Pour chaque organisation créée par vous
  FOR v_org IN 
    SELECT id, name 
    FROM organizations 
    WHERE created_by = v_user_id
  LOOP
    -- Insérer le lien (ignorer si déjà existant)
    INSERT INTO organization_members (organization_id, user_id, role)
    VALUES (v_org.id, v_user_id, 'creator')
    ON CONFLICT (organization_id, user_id) DO NOTHING;
    
    RAISE NOTICE 'Lien créé/vérifié: %', v_org.name;
  END LOOP;
  
  RAISE NOTICE 'Toutes les organisations ont été traitées';
END $$;

-- =====================================================
-- SOLUTION RAPIDE : TOUT RÉINITIALISER
-- =====================================================

-- SI RIEN NE FONCTIONNE, utilisez cette solution d'urgence :

-- 1. Désactiver complètement RLS
ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- 2. Supprimer toutes les policies
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON ' || quote_ident(r.tablename);
    END LOOP;
END $$;

-- 3. Réactiver RLS avec une policy très permissive
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated users" ON organizations
FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON organization_members
FOR ALL USING (auth.role() = 'authenticated');

-- =====================================================
-- NOTES IMPORTANTES
-- =====================================================

/*
POURQUOI CE PROBLÈME ?
Les policies RLS trop strictes ont bloqué l'accès aux données.

SOLUTION IMMÉDIATE :
1. Exécutez d'abord l'ÉTAPE 1 (Diagnostic)
2. Si vous voyez vos organisations dans les résultats, passez à l'ÉTAPE 2
3. Si vous ne voyez rien, passez à l'ÉTAPE 4

SOLUTION DÉFINITIVE :
Utilisez la SOLUTION RAPIDE (en bas) pour désactiver RLS temporairement,
puis reconfigurer progressivement les policies.
*/
