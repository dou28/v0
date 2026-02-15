-- Un seul fichier Google Sheet "Historique_Flotte" par organisation (onglets par véhicule)
-- Le compte de service ne crée qu'un fichier puis le transfère au dossier de stockage
ALTER TABLE organizations
ADD COLUMN IF NOT EXISTS history_spreadsheet_id TEXT;

COMMENT ON COLUMN organizations.history_spreadsheet_id IS 'ID du fichier Google Sheet unique Historique_Flotte (un onglet par véhicule), transféré au dossier de stockage';
