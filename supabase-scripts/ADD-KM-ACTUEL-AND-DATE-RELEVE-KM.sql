-- ============================================
-- AJOUTER LES COLONNES km_actuel ET date_releve_km À LA TABLE vehicles
-- ============================================
-- NOTE: Si votre base de données utilise déjà kmActuel (camelCase), 
-- vous pouvez ignorer la partie km_actuel de ce script

-- Ajouter la colonne km_actuel si elle n'existe pas
-- Note: La base de données peut utiliser kmActuel (camelCase) ou km_actuel (snake_case)
DO $$
BEGIN
    -- Vérifier si km_actuel existe
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'vehicles' 
        AND column_name = 'km_actuel'
    ) THEN
        -- Vérifier si kmActuel existe (camelCase)
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'vehicles' 
            AND column_name = 'kmActuel'
        ) THEN
            -- Si kmActuel existe, créer un alias ou renommer
            -- On garde les deux pour compatibilité
            ALTER TABLE vehicles ADD COLUMN km_actuel INTEGER;
            -- Copier les valeurs de kmActuel vers km_actuel
            UPDATE vehicles SET km_actuel = "kmActuel" WHERE "kmActuel" IS NOT NULL;
        ELSE
            -- Si aucune des deux n'existe, créer km_actuel
            ALTER TABLE vehicles ADD COLUMN km_actuel INTEGER DEFAULT 0;
        END IF;
    END IF;
END $$;

-- Ajouter la colonne date_releve_km si elle n'existe pas
ALTER TABLE vehicles
ADD COLUMN IF NOT EXISTS date_releve_km TEXT;

-- Ajouter des commentaires pour documenter les colonnes
COMMENT ON COLUMN vehicles.km_actuel IS 'Kilométrage actuel du véhicule (nombre entier)';
COMMENT ON COLUMN vehicles.date_releve_km IS 'Date de relevé du kilométrage';

-- ============================================
-- VÉRIFICATION
-- ============================================

-- Vérifier que les colonnes ont bien été ajoutées
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'vehicles'
AND column_name IN ('km_actuel', 'kmActuel', 'date_releve_km')
ORDER BY column_name;

-- Résultat attendu:
-- column_name     | data_type | column_default
-- date_releve_km  | text      | NULL
-- km_actuel       | integer   | 0 (ou la valeur par défaut)
