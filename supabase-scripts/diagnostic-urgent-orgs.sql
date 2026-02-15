-- ═══════════════════════════════════════════════════════════════════════
-- 🔍 DIAGNOSTIC ORGANISATIONS MANQUANTES - VERSION RAPIDE
-- ═══════════════════════════════════════════════════════════════════════
-- Date: 10 janvier 2026
-- Objectif: Identifier pourquoi les organisations ne s'affichent plus
-- ═══════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 1 : VÉRIFIER VOTRE PROFIL UTILISATEUR
-- ═══════════════════════════════════════════════════════════════════════

-- 1.1 Vérifier que vous êtes bien connecté
SELECT 
  auth.uid() as votre_user_id,
  auth.email() as votre_email;

-- Résultat attendu : Vous devez voir votre email et un UUID
-- Si NULL : Vous n'êtes pas authentifié dans Supabase SQL Editor

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 2 : VÉRIFIER VOS LIENS AVEC LES ORGANISATIONS
-- ═══════════════════════════════════════════════════════════════════════

-- 2.1 Compter vos liens
SELECT COUNT(*) as nb_liens
FROM organization_members
WHERE user_id = auth.uid();

-- Résultat attendu : Au moins 1
-- Si 0 : Les liens ont été supprimés !

-- 2.2 Détail de vos liens (si au moins 1)
SELECT 
  om.id,
  om.organization_id,
  om.role,
  om.created_at,
  o.name as nom_organisation,
  o.is_deleted as organisation_supprimee
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = auth.uid();

-- Résultat attendu : Vos organisations avec leurs noms
-- Si organisation_supprimee = true : L'org existe mais est marquée supprimée

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 3 : VÉRIFIER LES ORGANISATIONS EXISTANTES
-- ═══════════════════════════════════════════════════════════════════════

-- 3.1 Compter toutes les organisations
SELECT COUNT(*) as total_organisations
FROM organizations
WHERE is_deleted = false;

-- 3.2 Lister toutes les organisations (pour voir si elles existent)
SELECT 
  id,
  name,
  type,
  created_by,
  created_at,
  is_deleted
FROM organizations
ORDER BY created_at DESC
LIMIT 10;

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 4 : TESTER LA POLICY RLS
-- ═══════════════════════════════════════════════════════════════════════

-- 4.1 Test de la policy "View members of my organizations"
-- Cette requête teste si vous pouvez voir vos propres liens
SELECT 
  organization_id,
  role
FROM organization_members
WHERE user_id = auth.uid();

-- Si erreur ou 0 résultat : La policy RLS bloque l'accès

-- 4.2 Test de la policy "Members can view their organizations"
-- Cette requête simule ce que fait l'application
SELECT 
  o.id,
  o.name,
  o.type
FROM organizations o
WHERE o.id IN (
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid()
);

-- Si 0 résultat : La policy bloque ou les liens sont cassés

-- ═══════════════════════════════════════════════════════════════════════
-- ÉTAPE 5 : TEST DU JOIN (SIMULE L'APPLICATION)
-- ═══════════════════════════════════════════════════════════════════════

-- 5.1 Requête exacte utilisée par l'application
SELECT 
  om.role,
  om.organization_id,
  o.id as org_id,
  o.name as org_name,
  o.type as org_type,
  o.is_deleted
FROM organization_members om
LEFT JOIN organizations o ON o.id = om.organization_id
WHERE om.user_id = auth.uid()
AND (o.is_deleted = false OR o.is_deleted IS NULL);

-- Résultat attendu : Vos organisations
-- Si 0 : Les organisations sont supprimées ou les liens cassés

-- ═══════════════════════════════════════════════════════════════════════
-- SOLUTION D'URGENCE (SI 0 ORGANISATION)
-- ═══════════════════════════════════════════════════════════════════════

-- ⚠️ EXÉCUTER UNIQUEMENT SI L'ÉTAPE 2.1 MONTRE 0 LIEN

-- Option A : Trouver vos organisations par email
SELECT 
  id,
  name,
  type,
  created_by
FROM organizations
WHERE created_by IN (
  SELECT id FROM auth.users WHERE email = 'VOTRE_EMAIL_ICI'
)
AND is_deleted = false;

-- Si vous voyez des organisations, notez leur ID

-- Option B : Re-créer les liens (REMPLACER LES IDs)
-- ⚠️ Décommentez et adaptez UNIQUEMENT si nécessaire
/*
INSERT INTO organization_members (organization_id, user_id, role)
VALUES 
  ('ID_ORGANISATION_1', auth.uid(), 'creator'),
  ('ID_ORGANISATION_2', auth.uid(), 'creator')
ON CONFLICT (organization_id, user_id) DO NOTHING;
*/

-- ═══════════════════════════════════════════════════════════════════════
-- 📊 RÉSUMÉ DES VÉRIFICATIONS
-- ═══════════════════════════════════════════════════════════════════════

/*

CHECKLIST DE DIAGNOSTIC :
-------------------------
□ Étape 1.1 : auth.uid() retourne votre ID ?
□ Étape 2.1 : Vous avez au moins 1 lien ?
□ Étape 2.2 : Vos organisations ont un nom ?
□ Étape 3.1 : Il existe des organisations en base ?
□ Étape 4.1 : La policy permet de voir vos liens ?
□ Étape 4.2 : La policy permet de voir vos orgs ?
□ Étape 5.1 : Le JOIN retourne vos organisations ?

RÉSULTAT ATTENDU :
------------------
Étape 1.1 : 1 ligne avec votre email
Étape 2.1 : Nombre > 0
Étape 2.2 : Liste de vos organisations
Étape 5.1 : Vos organisations avec role, name, type

SI TOUT EST À 0 :
-----------------
→ Les liens organization_members ont été supprimés
→ Utiliser l'Option A puis Option B pour recréer les liens

SI ÉTAPE 5.1 = 0 MAIS ÉTAPE 2.2 > 0 :
--------------------------------------
→ Les organisations sont marquées is_deleted = true
→ Les restaurer avec UPDATE organizations SET is_deleted = false

SI auth.uid() = NULL :
----------------------
→ Vous n'êtes pas authentifié dans SQL Editor
→ Aller dans Settings > SQL Editor > Enable RLS
→ Ou utiliser un email direct dans les requêtes

*/

-- ═══════════════════════════════════════════════════════════════════════
-- ✅ FIN DU DIAGNOSTIC
-- ═══════════════════════════════════════════════════════════════════════

-- COMMENT UTILISER CE SCRIPT :
-- 1. Copier-coller TOUT dans Supabase SQL Editor
-- 2. Exécuter (Run)
-- 3. Observer les résultats de chaque étape
-- 4. Me communiquer les résultats pour analyse
-- 5. Je vous donnerai la solution exacte selon le diagnostic
