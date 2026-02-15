-- Script SQL pour ajouter les colonnes nécessaires au chatbot
-- Exécuter dans le dashboard Supabase SQL Editor

-- Ajout des colonnes techniques si elles n'existent pas
ALTER TABLE vehicles 
ADD COLUMN IF NOT EXISTS oil_type TEXT,
ADD COLUMN IF NOT EXISTS coolant_type TEXT,
ADD COLUMN IF NOT EXISTS color TEXT;

-- Index pour la recherche rapide par immatriculation (pour le @)
CREATE INDEX IF NOT EXISTS idx_vehicles_immatriculation ON vehicles (immatriculation);

-- Commentaires pour documentation
COMMENT ON COLUMN vehicles.oil_type IS 'Type d''huile moteur (ex: 5W-30, 10W-40)';
COMMENT ON COLUMN vehicles.coolant_type IS 'Type de liquide de refroidissement';
COMMENT ON COLUMN vehicles.color IS 'Couleur du véhicule';
