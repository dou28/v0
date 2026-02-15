-- Script pour ajouter les colonnes SIRET et TVA à la table clients_sci

-- 1️⃣ Ajouter la colonne SIRET
ALTER TABLE clients_sci 
ADD COLUMN IF NOT EXISTS siret TEXT;

-- 2️⃣ Ajouter la colonne numéro TVA
ALTER TABLE clients_sci 
ADD COLUMN IF NOT EXISTS num_tva TEXT;

-- 3️⃣ Créer un index sur SIRET pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_clients_sci_siret ON clients_sci(siret);

-- ✅ Vérification
DO $$
BEGIN
    RAISE NOTICE '✅ Colonnes SIRET et num_tva ajoutées à clients_sci';
    RAISE NOTICE '✅ Index créé sur SIRET';
END $$;
