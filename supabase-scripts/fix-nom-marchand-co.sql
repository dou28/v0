-- ✅ RESTAURATION DU NOM "Marchand & CO"
-- Si le nom a été écrasé par erreur depuis le module Taxi

-- 1. Afficher les organisations actuelles
SELECT 
  id,
  name as "Nom actuel",
  type as "Type",
  created_at as "Créé le"
FROM organizations
WHERE name ILIKE '%gcmt%' OR name ILIKE '%marchand%'
ORDER BY created_at DESC;

-- 2. Si vous voyez "gcmt du centre" au lieu de "Marchand & CO", 
--    décommentez et exécutez la ligne suivante en remplaçant l'ID :

-- UPDATE organizations 
-- SET name = 'Marchand & CO'
-- WHERE id = 'VOTRE_ID_ICI' AND name ILIKE '%gcmt%';

-- 3. Vérification après modification
-- SELECT id, name, type FROM organizations WHERE name = 'Marchand & CO';
