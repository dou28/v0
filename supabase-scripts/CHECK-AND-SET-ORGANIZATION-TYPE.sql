-- ====================================
-- VÉRIFIER ET CONFIGURER LE TYPE D'ORGANISATION
-- ====================================

-- 1️⃣ VOIR TOUTES LES ORGANISATIONS
SELECT 
  id,
  name,
  type,
  created_at
FROM organizations
ORDER BY created_at DESC;

-- 2️⃣ CHANGER LE TYPE DE VOTRE ORGANISATION "SCI" ou "Marchand & CO"
-- Remplacez 'VOTRE_ORG_ID' par l'ID réel de votre organisation

-- OPTION A : Si vous voulez transformer "SCI" en "Mécanique et Carrosserie"
UPDATE organizations
SET type = 'Mécanique et Carrosserie'
WHERE name = 'SCI';

-- OPTION B : Si vous voulez transformer "Marchand & CO" en "Mécanique et Carrosserie"
-- UPDATE organizations
-- SET type = 'Mécanique et Carrosserie'
-- WHERE name = 'Marchand & CO';

-- 3️⃣ VÉRIFIER QUE LE CHANGEMENT A ÉTÉ EFFECTUÉ
SELECT 
  id,
  name,
  type,
  created_at
FROM organizations
WHERE type = 'Mécanique et Carrosserie';

-- 4️⃣ SI VOUS VOULEZ CRÉER UNE NOUVELLE ORGANISATION DE TYPE "Mécanique et Carrosserie"
-- INSERT INTO organizations (name, type)
-- VALUES ('Mon Atelier MCO', 'Mécanique et Carrosserie');
