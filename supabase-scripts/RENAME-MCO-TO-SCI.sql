-- ============================================
-- RENOMMER LES TABLES MCO EN SCI
-- ============================================

-- 1️⃣ Supprimer les vues qui dépendent des tables
DROP VIEW IF EXISTS v_interventions_complete;
DROP VIEW IF EXISTS v_stats_interventions;

-- 2️⃣ Renommer les tables
ALTER TABLE clients_mco RENAME TO clients_sci;
ALTER TABLE vehicles_mco RENAME TO vehicles_sci;
ALTER TABLE interventions_mco RENAME TO interventions_sci;
ALTER TABLE notes_mco RENAME TO notes_sci;

-- 3️⃣ Renommer les index
ALTER INDEX IF EXISTS idx_clients_mco_nom RENAME TO idx_clients_sci_nom;
ALTER INDEX IF EXISTS idx_clients_mco_email RENAME TO idx_clients_sci_email;
ALTER INDEX IF EXISTS idx_clients_mco_organization_id RENAME TO idx_clients_sci_organization_id;

ALTER INDEX IF EXISTS idx_vehicles_mco_immatriculation RENAME TO idx_vehicles_sci_immatriculation;
ALTER INDEX IF EXISTS idx_vehicles_mco_proprietaire_id RENAME TO idx_vehicles_sci_proprietaire_id;
ALTER INDEX IF EXISTS idx_vehicles_mco_organization_id RENAME TO idx_vehicles_sci_organization_id;

ALTER INDEX IF EXISTS idx_interventions_mco_client_id RENAME TO idx_interventions_sci_client_id;
ALTER INDEX IF EXISTS idx_interventions_mco_vehicule_id RENAME TO idx_interventions_sci_vehicule_id;
ALTER INDEX IF EXISTS idx_interventions_mco_statut RENAME TO idx_interventions_sci_statut;
ALTER INDEX IF EXISTS idx_interventions_mco_type RENAME TO idx_interventions_sci_type;
ALTER INDEX IF EXISTS idx_interventions_mco_created_at RENAME TO idx_interventions_sci_created_at;
ALTER INDEX IF EXISTS idx_interventions_mco_organization_id RENAME TO idx_interventions_sci_organization_id;

ALTER INDEX IF EXISTS idx_notes_mco_date RENAME TO idx_notes_sci_date;
ALTER INDEX IF EXISTS idx_notes_mco_important RENAME TO idx_notes_sci_important;
ALTER INDEX IF EXISTS idx_notes_mco_organization_id RENAME TO idx_notes_sci_organization_id;

-- 4️⃣ Recréer les vues avec les nouveaux noms
CREATE OR REPLACE VIEW v_interventions_complete AS
SELECT 
  i.*,
  c.nom as client_nom,
  c.prenom as client_prenom,
  c.telephone as client_telephone,
  v.immatriculation as vehicule_immat,
  v.marque as vehicule_marque,
  v.modele as vehicule_modele
FROM interventions_sci i
JOIN clients_sci c ON c.id = i.client_id
JOIN vehicles_sci v ON v.id = i.vehicule_id;

CREATE OR REPLACE VIEW v_stats_interventions AS
SELECT 
  type,
  statut,
  COUNT(*) as nombre,
  SUM(total) as ca_total,
  AVG(total) as ca_moyen,
  organization_id
FROM interventions_sci
GROUP BY type, statut, organization_id;

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

SELECT 
  '✅ Tables renommées en _sci' as status,
  table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE '%_sci'
ORDER BY table_name;
