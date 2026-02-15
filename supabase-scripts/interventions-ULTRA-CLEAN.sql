-- ============================================
-- 🧹 NETTOYAGE ULTRA-COMPLET DES INTERVENTIONS
-- ============================================

-- Étape 1 : Désactiver temporairement RLS
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- Étape 2 : Supprimer TOUTES les policies (en listant toutes celles possibles)
DO $$ 
DECLARE
    pol_record RECORD;
BEGIN
    FOR pol_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'interventions'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.interventions', pol_record.policyname);
        RAISE NOTICE 'Suppression policy: %', pol_record.policyname;
    END LOOP;
END $$;

-- Étape 3 : Supprimer tous les triggers
DO $$ 
DECLARE
    trig_record RECORD;
BEGIN
    FOR trig_record IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'interventions'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.interventions', trig_record.trigger_name);
        RAISE NOTICE 'Suppression trigger: %', trig_record.trigger_name;
    END LOOP;
END $$;

-- Étape 4 : Supprimer toutes les fonctions liées
DROP FUNCTION IF EXISTS update_interventions_updated_at() CASCADE;
DROP FUNCTION IF EXISTS handle_interventions_entity() CASCADE;
DROP FUNCTION IF EXISTS check_interventions_entity() CASCADE;

-- Étape 5 : Supprimer toutes les contraintes de clé étrangère
ALTER TABLE public.interventions DROP CONSTRAINT IF EXISTS interventions_organization_id_fkey CASCADE;
ALTER TABLE public.interventions DROP CONSTRAINT IF EXISTS interventions_vehicule_id_fkey CASCADE;
ALTER TABLE public.interventions DROP CONSTRAINT IF EXISTS interventions_client_id_fkey CASCADE;
ALTER TABLE public.interventions DROP CONSTRAINT IF EXISTS interventions_entity_id_fkey CASCADE;
ALTER TABLE public.interventions DROP CONSTRAINT IF EXISTS interventions_vehicle_id_fkey CASCADE;

-- Étape 6 : Supprimer la colonne entity_id si elle existe
ALTER TABLE public.interventions DROP COLUMN IF EXISTS entity_id CASCADE;

-- Étape 7 : Ajouter les colonnes manquantes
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

-- Étape 8 : Copier les données des anciennes colonnes
UPDATE public.interventions SET cout_total = cout WHERE cout_total IS NULL AND cout IS NOT NULL;
UPDATE public.interventions SET statut = status WHERE statut IS NULL AND status IS NOT NULL;
UPDATE public.interventions SET priorite = priority WHERE priorite IS NULL AND priority IS NOT NULL;
UPDATE public.interventions SET pieces_requises = pieces WHERE pieces_requises IS NULL AND pieces IS NOT NULL;

-- Étape 9 : Recréer les contraintes de clé étrangère
ALTER TABLE public.interventions 
ADD CONSTRAINT interventions_organization_id_fkey 
FOREIGN KEY (organization_id) 
REFERENCES public.organizations(id) 
ON DELETE CASCADE;

ALTER TABLE public.interventions 
ADD CONSTRAINT interventions_vehicule_id_fkey 
FOREIGN KEY (vehicule_id) 
REFERENCES public.vehicles(id) 
ON DELETE SET NULL;

-- Étape 10 : Créer les index
DROP INDEX IF EXISTS idx_interventions_organization;
DROP INDEX IF EXISTS idx_interventions_vehicule;
DROP INDEX IF EXISTS idx_interventions_client;
DROP INDEX IF EXISTS idx_interventions_statut;
DROP INDEX IF EXISTS idx_interventions_type;
DROP INDEX IF EXISTS idx_interventions_date_debut;

CREATE INDEX idx_interventions_organization ON public.interventions(organization_id);
CREATE INDEX idx_interventions_vehicule ON public.interventions(vehicule_id);
CREATE INDEX idx_interventions_client ON public.interventions(client_id);
CREATE INDEX idx_interventions_statut ON public.interventions(statut);
CREATE INDEX idx_interventions_type ON public.interventions(type);
CREATE INDEX idx_interventions_date_debut ON public.interventions(date_debut);

-- Étape 11 : Réactiver RLS
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- Étape 12 : Créer les nouvelles policies (avec des noms uniques)
CREATE POLICY "pol_interventions_select"
ON public.interventions
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "pol_interventions_insert"
ON public.interventions
FOR INSERT
WITH CHECK (
  organization_id IN (
    SELECT organization_id 
    FROM public.organization_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "pol_interventions_update"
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

CREATE POLICY "pol_interventions_delete"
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

-- Étape 13 : Créer le trigger pour updated_at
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
-- ✅ VÉRIFICATION FINALE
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
  RAISE NOTICE '✅ NETTOYAGE ET RECONFIGURATION RÉUSSIS !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes totales : %', col_count;
  RAISE NOTICE '🔒 Policies RLS : %', pol_count;
  RAISE NOTICE '📊 Index : %', idx_count;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Table prête !';
  RAISE NOTICE '========================================';
END $$;

-- Afficher les colonnes disponibles
SELECT 
  '✅ COLONNES FINALES' as resultat,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'interventions'
ORDER BY ordinal_position;
