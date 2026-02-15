-- ============================================
-- Ajouter le champ kilometrage à la table interventions
-- ============================================

-- Ajouter la colonne kilometrage si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'interventions' 
        AND column_name = 'kilometrage'
    ) THEN
        ALTER TABLE public.interventions 
        ADD COLUMN kilometrage NUMERIC;
        
        RAISE NOTICE '✅ Colonne kilometrage ajoutée à la table interventions';
    ELSE
        RAISE NOTICE '⚠️ La colonne kilometrage existe déjà';
    END IF;
END $$;

-- Ajouter la colonne remarques si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'interventions' 
        AND column_name = 'remarques'
    ) THEN
        ALTER TABLE public.interventions 
        ADD COLUMN remarques TEXT;
        
        RAISE NOTICE '✅ Colonne remarques ajoutée à la table interventions';
    ELSE
        RAISE NOTICE '⚠️ La colonne remarques existe déjà';
    END IF;
END $$;

-- ============================================
-- Créer la table recurring_locations pour les lieux récurrents
-- ============================================

CREATE TABLE IF NOT EXISTS public.recurring_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Un lieu ne peut être ajouté qu'une fois par organisation
    CONSTRAINT unique_location_per_org UNIQUE (organization_id, name)
);

-- Activer RLS
ALTER TABLE public.recurring_locations ENABLE ROW LEVEL SECURITY;

-- Supprimer les politiques existantes si elles existent (pour permettre la réexécution du script)
DROP POLICY IF EXISTS "Users can view locations of their organizations" ON public.recurring_locations;
DROP POLICY IF EXISTS "Users can insert locations for their organizations" ON public.recurring_locations;
DROP POLICY IF EXISTS "Users can delete locations from their organizations" ON public.recurring_locations;

-- Politique : Les utilisateurs peuvent voir les lieux de leurs organisations
CREATE POLICY "Users can view locations of their organizations"
    ON public.recurring_locations
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_locations.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Politique : Les utilisateurs peuvent ajouter des lieux pour leurs organisations
CREATE POLICY "Users can insert locations for their organizations"
    ON public.recurring_locations
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_locations.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Politique : Les utilisateurs peuvent supprimer des lieux de leurs organisations
CREATE POLICY "Users can delete locations from their organizations"
    ON public.recurring_locations
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_locations.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Index pour améliorer les performances de recherche
CREATE INDEX IF NOT EXISTS idx_recurring_locations_org_name 
    ON public.recurring_locations(organization_id, name);

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_recurring_locations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS update_recurring_locations_updated_at ON public.recurring_locations;

CREATE TRIGGER update_recurring_locations_updated_at
    BEFORE UPDATE ON public.recurring_locations
    FOR EACH ROW
    EXECUTE FUNCTION update_recurring_locations_updated_at();

-- ============================================
-- Créer la table recurring_intervention_types pour les types d'intervention récurrents
-- ============================================

CREATE TABLE IF NOT EXISTS public.recurring_intervention_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Un type ne peut être ajouté qu'une fois par organisation
    CONSTRAINT unique_type_per_org UNIQUE (organization_id, name)
);

-- Activer RLS
ALTER TABLE public.recurring_intervention_types ENABLE ROW LEVEL SECURITY;

-- Supprimer les politiques existantes si elles existent (pour permettre la réexécution du script)
DROP POLICY IF EXISTS "Users can view types of their organizations" ON public.recurring_intervention_types;
DROP POLICY IF EXISTS "Users can insert types for their organizations" ON public.recurring_intervention_types;
DROP POLICY IF EXISTS "Users can delete types from their organizations" ON public.recurring_intervention_types;

-- Politique : Les utilisateurs peuvent voir les types de leurs organisations
CREATE POLICY "Users can view types of their organizations"
    ON public.recurring_intervention_types
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_intervention_types.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Politique : Les utilisateurs peuvent ajouter des types pour leurs organisations
CREATE POLICY "Users can insert types for their organizations"
    ON public.recurring_intervention_types
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_intervention_types.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Politique : Les utilisateurs peuvent supprimer des types de leurs organisations
CREATE POLICY "Users can delete types from their organizations"
    ON public.recurring_intervention_types
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.organization_members
            WHERE organization_members.organization_id = recurring_intervention_types.organization_id
            AND organization_members.user_id = auth.uid()
        )
    );

-- Index pour améliorer les performances de recherche
CREATE INDEX IF NOT EXISTS idx_recurring_intervention_types_org_name 
    ON public.recurring_intervention_types(organization_id, name);

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_recurring_intervention_types_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS update_recurring_intervention_types_updated_at ON public.recurring_intervention_types;

CREATE TRIGGER update_recurring_intervention_types_updated_at
    BEFORE UPDATE ON public.recurring_intervention_types
    FOR EACH ROW
    EXECUTE FUNCTION update_recurring_intervention_types_updated_at();
