-- ============================================
-- 🧹 NETTOYAGE COMPLET DE LA TABLE INTERVENTIONS
-- ============================================

-- Supprimer toutes les policies existantes
DROP POLICY IF EXISTS "Enable read access for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable insert for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable update for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable delete for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Users can view interventions of their organizations" ON public.interventions;
DROP POLICY IF EXISTS "Managers can create interventions" ON public.interventions;
DROP POLICY IF EXISTS "Managers can update interventions" ON public.interventions;
DROP POLICY IF EXISTS "Admins can delete interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all for authenticated users" ON public.interventions;

-- Supprimer le trigger et la fonction
DROP TRIGGER IF EXISTS trigger_interventions_updated_at ON public.interventions;
DROP FUNCTION IF EXISTS update_interventions_updated_at();

-- Supprimer tous les index
DROP INDEX IF EXISTS idx_interventions_organization;
DROP INDEX IF EXISTS idx_interventions_vehicule;
DROP INDEX IF EXISTS idx_interventions_client;
DROP INDEX IF EXISTS idx_interventions_statut;
DROP INDEX IF EXISTS idx_interventions_type;
DROP INDEX IF EXISTS idx_interventions_date_debut;
DROP INDEX IF EXISTS idx_interventions_org_id;
DROP INDEX IF EXISTS idx_interventions_vehicle_id;

-- Supprimer la table
DROP TABLE IF EXISTS public.interventions CASCADE;

-- ============================================
-- ✅ CRÉATION PROPRE DE LA TABLE INTERVENTIONS
-- ============================================

CREATE TABLE public.interventions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  
  -- Références véhicule/client
  vehicule_id uuid,
  client_id uuid,
  
  -- Type et détails
  type text NOT NULL,
  description text NOT NULL,
  lieu text,
  
  -- Pièces et coûts
  pieces_requises text,
  prix_pieces numeric DEFAULT 0,
  taux_horaire numeric DEFAULT 50,
  temps_estime numeric DEFAULT 1,
  cout_total numeric DEFAULT 0,
  
  -- Kilométrage
  kilometrage integer,
  
  -- Statut et priorité
  statut text DEFAULT 'en_attente',
  priorite text DEFAULT 'normale',
  
  -- Dates
  date_debut date,
  date_fin date,
  date_prevue date,
  
  -- Personnel
  technicien text,
  carrossier text,
  
  -- Facturation
  facture_envoyee boolean DEFAULT false,
  
  -- Photos/documents
  photos text[],
  factures text[],
  
  -- Informations texte (pour affichage)
  vehicule_immatriculation text,
  client_nom text,
  
  -- Métadonnées
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid,
  
  -- Contraintes
  CONSTRAINT interventions_organization_id_fkey 
    FOREIGN KEY (organization_id) 
    REFERENCES public.organizations(id) 
    ON DELETE CASCADE,
  CONSTRAINT interventions_vehicule_id_fkey 
    FOREIGN KEY (vehicule_id) 
    REFERENCES public.vehicles(id) 
    ON DELETE SET NULL
);

-- ============================================
-- 📊 CRÉATION DES INDEX
-- ============================================

CREATE INDEX idx_interventions_organization ON public.interventions(organization_id);
CREATE INDEX idx_interventions_vehicule ON public.interventions(vehicule_id);
CREATE INDEX idx_interventions_client ON public.interventions(client_id);
CREATE INDEX idx_interventions_statut ON public.interventions(statut);
CREATE INDEX idx_interventions_type ON public.interventions(type);
CREATE INDEX idx_interventions_date_debut ON public.interventions(date_debut);

-- ============================================
-- 🔒 ACTIVATION RLS ET POLICIES
-- ============================================

ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- Policy SELECT : Membres de l'organisation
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

-- Policy INSERT : Tous les membres authentifiés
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

-- Policy UPDATE : Tous les membres authentifiés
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

-- Policy DELETE : Admins uniquement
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

-- ============================================
-- ⚙️ TRIGGER POUR updated_at
-- ============================================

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
  -- Compter les colonnes
  SELECT COUNT(*) INTO col_count
  FROM information_schema.columns
  WHERE table_name = 'interventions';
  
  -- Compter les policies
  SELECT COUNT(*) INTO pol_count
  FROM pg_policies
  WHERE tablename = 'interventions';
  
  -- Compter les index
  SELECT COUNT(*) INTO idx_count
  FROM pg_indexes
  WHERE tablename = 'interventions';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ TABLE INTERVENTIONS CRÉÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes : %', col_count;
  RAISE NOTICE '🔒 Policies RLS : %', pol_count;
  RAISE NOTICE '📊 Index : %', idx_count;
  RAISE NOTICE '⚙️ Trigger updated_at : Actif';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Structure complète et prête !';
  RAISE NOTICE '========================================';
END $$;
