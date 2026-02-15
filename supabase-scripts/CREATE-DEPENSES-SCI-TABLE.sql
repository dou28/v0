-- ====================================
-- CRÉER LA TABLE depenses_sci
-- ====================================

-- 1️⃣ CRÉER LA TABLE
CREATE TABLE IF NOT EXISTS depenses_sci (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    produit VARCHAR(255) NOT NULL,
    prix_unite DECIMAL(10, 2) NOT NULL,
    quantite INTEGER NOT NULL DEFAULT 1,
    tva_taux DECIMAL(5, 2) NOT NULL DEFAULT 20.00,
    type VARCHAR(20) NOT NULL CHECK (type IN ('mecanique', 'carrosserie')),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2️⃣ CRÉER LES INDEX
CREATE INDEX IF NOT EXISTS idx_depenses_sci_organization ON depenses_sci(organization_id);
CREATE INDEX IF NOT EXISTS idx_depenses_sci_type ON depenses_sci(type);
CREATE INDEX IF NOT EXISTS idx_depenses_sci_date ON depenses_sci(date);

-- 3️⃣ CRÉER UNE FONCTION POUR CALCULER LE TOTAL HT
CREATE OR REPLACE FUNCTION calculate_depense_total_ht()
RETURNS TRIGGER AS $$
BEGIN
    -- Le total HT est calculé automatiquement : prix_unite * quantite
    -- On peut l'ajouter comme colonne calculée si nécessaire
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4️⃣ CRÉER UNE VUE POUR LES STATISTIQUES
CREATE OR REPLACE VIEW v_depenses_stats AS
SELECT 
    organization_id,
    type,
    COUNT(*) as nb_depenses,
    SUM(prix_unite * quantite) as total_ht,
    SUM(prix_unite * quantite * (1 + tva_taux / 100)) as total_ttc,
    SUM(prix_unite * quantite * tva_taux / 100) as total_tva
FROM depenses_sci
GROUP BY organization_id, type;

-- 5️⃣ CRÉER LES POLITIQUES RLS
ALTER TABLE depenses_sci ENABLE ROW LEVEL SECURITY;

-- Permettre la lecture pour les membres de l'organisation
CREATE POLICY "Enable read access for organization members"
ON depenses_sci
FOR SELECT
TO authenticated
USING (
    organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Permettre l'insertion pour les membres de l'organisation
CREATE POLICY "Enable insert for organization members"
ON depenses_sci
FOR INSERT
TO authenticated
WITH CHECK (
    organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Permettre la modification pour les membres de l'organisation
CREATE POLICY "Enable update for organization members"
ON depenses_sci
FOR UPDATE
TO authenticated
USING (
    organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
    )
);

-- Permettre la suppression pour les membres de l'organisation
CREATE POLICY "Enable delete for organization members"
ON depenses_sci
FOR DELETE
TO authenticated
USING (
    organization_id IN (
        SELECT organization_id 
        FROM organization_members 
        WHERE user_id = auth.uid()
    )
);

-- 6️⃣ CRÉER UN TRIGGER POUR updated_at
CREATE OR REPLACE FUNCTION update_depenses_sci_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_depenses_sci_updated_at
BEFORE UPDATE ON depenses_sci
FOR EACH ROW
EXECUTE FUNCTION update_depenses_sci_updated_at();

-- ✅ TERMINÉ !
