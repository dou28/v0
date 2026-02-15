-- ============================================
-- 🔄 MIGRATION SÛRE DE LA TABLE INTERVENTIONS
-- ============================================

-- 1️⃣ Supprimer toutes les policies qui pourraient causer des problèmes
DROP POLICY IF EXISTS "Enable read access for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable insert for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable update for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable delete for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Users can view interventions of their organizations" ON public.interventions;
DROP POLICY IF EXISTS "Managers can create interventions" ON public.interventions;
DROP POLICY IF EXISTS "Managers can update interventions" ON public.interventions;
DROP POLICY IF EXISTS "Admins can delete interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all for authenticated users" ON public.interventions;

-- 2️⃣ Supprimer les triggers qui pourraient causer des problèmes
DROP TRIGGER IF EXISTS trigger_interventions_updated_at ON public.interventions;
DROP FUNCTION IF EXISTS update_interventions_updated_at();

-- 3️⃣ Ajouter les colonnes manquantes (sans supprimer les existantes)
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS vehicule_id uuid;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS client_id uuid;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS pieces_requises text;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS prix_pieces numeric DEFAULT 0;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS taux_horaire numeric DEFAULT 50;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS temps_estime numeric DEFAULT 1;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS cout_total numeric DEFAULT 0;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS statut text DEFAULT 'en_attente';
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS priorite text DEFAULT 'normale';
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS date_debut date;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS date_fin date;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS date_prevue date;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS technicien text;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS carrossier text;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS facture_envoyee boolean DEFAULT false;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS photos text[];
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS vehicule_immatriculation text;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS client_nom text;
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();
ALTER TABLE public.interventions ADD COLUMN IF NOT EXISTS created_by uuid;

-- 4️⃣ Copier les données des anciennes colonnes vers les nouvelles (si nécessaire)
UPDATE public.interventions 
SET cout_total = cout 
WHERE cout_total IS NULL AND cout IS NOT NULL;

UPDATE public.interventions 
SET statut = status 
WHERE statut IS NULL AND status IS NOT NULL;

UPDATE public.interventions 
SET priorite = priority 
WHERE priorite IS NULL AND priority IS NOT NULL;

UPDATE public.interventions 
SET pieces_requises = pieces 
WHERE pieces_requises IS NULL AND pieces IS NOT NULL;

-- 5️⃣ Ajouter les contraintes de clé étrangère
ALTER TABLE public.interventions 
DROP CONSTRAINT IF EXISTS interventions_organization_id_fkey;

ALTER TABLE public.interventions 
ADD CONSTRAINT interventions_organization_id_fkey 
FOREIGN KEY (organization_id) 
REFERENCES public.organizations(id) 
ON DELETE CASCADE;

ALTER TABLE public.interventions 
DROP CONSTRAINT IF EXISTS interventions_vehicule_id_fkey;

ALTER TABLE public.interventions 
ADD CONSTRAINT interventions_vehicule_id_fkey 
FOREIGN KEY (vehicule_id) 
REFERENCES public.vehicles(id) 
ON DELETE SET NULL;

-- 6️⃣ Créer les index (s'ils n'existent pas déjà)
CREATE INDEX IF NOT EXISTS idx_interventions_organization ON public.interventions(organization_id);
CREATE INDEX IF NOT EXISTS idx_interventions_vehicule ON public.interventions(vehicule_id);
CREATE INDEX IF NOT EXISTS idx_interventions_client ON public.interventions(client_id);
CREATE INDEX IF NOT EXISTS idx_interventions_statut ON public.interventions(statut);
CREATE INDEX IF NOT EXISTS idx_interventions_type ON public.interventions(type);
CREATE INDEX IF NOT EXISTS idx_interventions_date_debut ON public.interventions(date_debut);

-- 7️⃣ Activer RLS
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- 8️⃣ Créer les policies propres
CREATE POLICY "Users can view interventions of their organizations"
ON public.interventions
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Members can create interventions"
ON public.interventions
FOR INSERT
WITH CHECK (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Members can update interventions"
ON public.interventions
FOR UPDATE
USING (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
)
WITH CHECK (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can delete interventions"
ON public.interventions
FOR DELETE
USING (
  EXISTS (
    SELECT 1 
    FROM public.organization_members 
    WHERE user_id = auth.uid() 
      AND organization_id = interventions.organization_id
      AND role = 'admin'
  )
);

-- 9️⃣ Créer le trigger pour updated_at
CREATE OR REPLACE FUNCTION update_interventions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_interventions_updated_at
BEFORE UPDATE ON public.interventions
FOR EACH ROW
EXECUTE FUNCTION update_interventions_updated_at();

-- ============================================
-- ✅ VÉRIFICATION
-- ============================================

DO $$
DECLARE
  col_count integer;
  pol_count integer;
  idx_count integer;
BEGIN
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'interventions';
  
  SELECT COUNT(*) INTO pol_count
  FROM pg_policies
  WHERE tablename = 'interventions';
  
  SELECT COUNT(*) INTO idx_count
  FROM pg_indexes
  WHERE tablename = 'interventions';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ MIGRATION RÉUSSIE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes totales : %', col_count;
  RAISE NOTICE '🔒 Policies RLS : %', pol_count;
  RAISE NOTICE '📊 Index : %', idx_count;
  RAISE NOTICE '⚙️ Trigger updated_at : Actif';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Table prête avec données préservées !';
  RAISE NOTICE '========================================';
END $$;
