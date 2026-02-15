-- ============================================================================
-- CRÉATION MANUELLE : CRÉER DES CHAUFFEURS POUR CHAQUE ORGANISATION
-- ============================================================================
-- Si aucune référence n'existe dans driver_assignments, créez manuellement
-- ============================================================================

-- DÉSACTIVER RLS TEMPORAIREMENT
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- OPTION 1 : CRÉER UN CHAUFFEUR PAR ORGANISATION (EXEMPLE)
-- ============================================================================

-- Créer un chauffeur de test pour chaque organisation
INSERT INTO drivers (
  id,
  organization_id,
  nom,
  prenom,
  email,
  tel,
  statut,
  created_at
)
SELECT 
  gen_random_uuid() as id,
  o.id as organization_id,
  'Chauffeur' as nom,
  'Test' as prenom,
  NULL as email,
  NULL as tel,
  'Disponible' as statut,
  NOW() as created_at
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM drivers d WHERE d.organization_id = o.id
)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- OPTION 2 : CRÉER PLUSIEURS CHAUFFEURS PAR ORGANISATION
-- ============================================================================

-- Décommentez et modifiez selon vos besoins :
/*
INSERT INTO drivers (
  organization_id,
  nom,
  prenom,
  email,
  tel,
  statut
)
VALUES
  -- Exemple pour l'organisation "Marchand & CO"
  ('abf6a3a9-3549-40d5-80d2-81d79c888d36', 'DUPONT', 'Jean', 'jean.dupont@example.com', '0123456789', 'Disponible'),
  ('abf6a3a9-3549-40d5-80d2-81d79c888d36', 'MARTIN', 'Pierre', 'pierre.martin@example.com', '0123456790', 'Disponible'),
  -- Ajoutez d'autres chauffeurs ici
  ('e0b32ebb-7a52-4049-beca-6f081f1b36d5', 'DURAND', 'Marie', 'marie.durand@example.com', '0123456791', 'Disponible');
*/

-- ============================================================================
-- OPTION 3 : CRÉER DEPUIS UNE TABLE TEMPORAIRE
-- ============================================================================

-- Si vous avez les données dans Excel/CSV, créez une table temporaire :
/*
CREATE TEMP TABLE temp_drivers (
  nom TEXT,
  prenom TEXT,
  email TEXT,
  tel TEXT,
  organization_name TEXT
);

-- Insérez vos données ici (exemple) :
INSERT INTO temp_drivers VALUES
  ('DUPONT', 'Jean', 'jean@example.com', '0123456789', 'Marchand & CO'),
  ('MARTIN', 'Pierre', 'pierre@example.com', '0123456790', 'Eco');

-- Puis insérez dans drivers :
INSERT INTO drivers (organization_id, nom, prenom, email, tel, statut)
SELECT 
  o.id,
  td.nom,
  td.prenom,
  td.email,
  td.tel,
  'Disponible'
FROM temp_drivers td
JOIN organizations o ON o.name = td.organization_name;
*/

-- ============================================================================
-- VÉRIFICATION
-- ============================================================================

-- Compter les chauffeurs créés
SELECT 
  'CHAUFFEURS CRÉÉS' as etape,
  COUNT(*) as total,
  COUNT(DISTINCT organization_id) as organisations
FROM drivers;

-- Lister les chauffeurs par organisation
SELECT 
  o.name as organisation,
  COUNT(d.id) as nombre_chauffeurs,
  STRING_AGG(d.nom || ' ' || d.prenom, ', ') as noms_chauffeurs
FROM organizations o
LEFT JOIN drivers d ON d.organization_id = o.id
GROUP BY o.id, o.name
ORDER BY nombre_chauffeurs DESC;

-- ============================================================================
-- RÉACTIVER RLS
-- ============================================================================

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Créer les politiques RLS permissives
DROP POLICY IF EXISTS "Users can view drivers of their organization" ON drivers;
CREATE POLICY "Users can view drivers of their organization"
  ON drivers
  FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
CREATE POLICY "Users can insert drivers in their organization"
  ON drivers
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can update drivers of their organization" ON drivers;
CREATE POLICY "Users can update drivers of their organization"
  ON drivers
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can delete drivers of their organization" ON drivers;
CREATE POLICY "Users can delete drivers of their organization"
  ON drivers
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- INSTRUCTIONS
-- ============================================================================
-- 1. Exécutez d'abord : diagnostic-pourquoi-0-chauffeurs.sql
-- 2. Si aucune référence n'existe, utilisez ce script pour créer manuellement
-- 3. Modifiez les exemples ci-dessus avec vos vraies données
-- ============================================================================
