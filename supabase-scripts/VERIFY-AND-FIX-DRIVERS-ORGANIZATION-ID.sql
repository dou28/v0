-- ============================================
-- VÉRIFIER ET AJOUTER organization_id À LA TABLE drivers
-- ============================================

-- Vérifier si la colonne organization_id existe
DO $$
BEGIN
    -- Vérifier si organization_id existe dans drivers
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'drivers'
        AND column_name = 'organization_id'
    ) THEN
        -- Ajouter la colonne organization_id
        ALTER TABLE drivers
        ADD COLUMN organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE;
        
        -- Créer un index pour améliorer les performances
        CREATE INDEX IF NOT EXISTS idx_drivers_organization_id ON drivers(organization_id);
        
        RAISE NOTICE 'Colonne organization_id ajoutée à la table drivers';
    ELSE
        RAISE NOTICE 'La colonne organization_id existe déjà dans la table drivers';
    END IF;
END $$;

-- Vérifier la structure de la table drivers
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'drivers'
ORDER BY ordinal_position;
