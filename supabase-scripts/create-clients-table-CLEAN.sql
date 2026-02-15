-- 📋 CRÉATION DE LA TABLE CLIENTS (ULTRA-CLEAN)
-- Supprime et recrée proprement la table clients

-- ============================================
-- 0️⃣ NETTOYAGE COMPLET
-- ============================================

-- Désactiver temporairement RLS
ALTER TABLE IF EXISTS public.clients DISABLE ROW LEVEL SECURITY;

-- Supprimer les policies existantes
DO $$
DECLARE
    policy_name TEXT;
BEGIN
    FOR policy_name IN (SELECT policyname FROM pg_policies WHERE tablename = 'clients')
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || policy_name || '" ON public.clients;';
    END LOOP;
END
$$;

-- Supprimer les triggers existants
DO $$
DECLARE
    trigger_rec RECORD;
BEGIN
    FOR trigger_rec IN (SELECT tgname FROM pg_trigger JOIN pg_class ON tgrelid = pg_class.oid WHERE relname = 'clients')
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || trigger_rec.tgname || ' ON public.clients;';
    END LOOP;
END
$$;

-- Supprimer les fonctions associées
DROP FUNCTION IF EXISTS public.update_clients_updated_at_trigger_func();

-- Supprimer la colonne client_id de vehicles si elle existe
ALTER TABLE IF EXISTS public.vehicles DROP COLUMN IF EXISTS client_id;

-- Supprimer la table clients
DROP TABLE IF EXISTS public.clients CASCADE;

-- ============================================
-- 1️⃣ CRÉATION DE LA TABLE
-- ============================================

CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  
  -- Type de client
  type TEXT NOT NULL CHECK (type IN ('particulier', 'professionnel')),
  
  -- Informations communes
  nom TEXT NOT NULL,
  prenom TEXT,
  telephone TEXT,
  email TEXT,
  adresse TEXT,
  code_postal TEXT,
  ville TEXT,
  
  -- Informations pour professionnels uniquement
  nom_entreprise TEXT,
  siret TEXT,
  num_tva TEXT,
  
  -- Facturation
  taux_tva NUMERIC DEFAULT 20,
  appliquer_tva BOOLEAN DEFAULT TRUE,
  
  -- Métadonnées
  notes TEXT,
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL
);

-- ============================================
-- 2️⃣ INDEX POUR PERFORMANCE
-- ============================================

CREATE INDEX idx_clients_organization_id ON public.clients(organization_id);
CREATE INDEX idx_clients_type ON public.clients(type);
CREATE INDEX idx_clients_nom ON public.clients(nom);
CREATE INDEX idx_clients_email ON public.clients(email);

-- ============================================
-- 3️⃣ RLS POLICIES
-- ============================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- SELECT : Membres de l'organisation
CREATE POLICY "pol_clients_select_org_members"
ON public.clients
FOR SELECT
USING (
  organization_id IN (
    SELECT om.organization_id
    FROM public.organization_members om
    WHERE om.user_id = auth.uid()
  )
);

-- INSERT : Managers et Admins
CREATE POLICY "pol_clients_insert_managers_admins"
ON public.clients
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    JOIN public.user_profiles up ON om.user_id = up.id
    WHERE om.organization_id = clients.organization_id
      AND om.user_id = auth.uid()
      AND up.role IN ('admin', 'manager')
  )
);

-- UPDATE : Managers et Admins
CREATE POLICY "pol_clients_update_managers_admins"
ON public.clients
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    JOIN public.user_profiles up ON om.user_id = up.id
    WHERE om.organization_id = clients.organization_id
      AND om.user_id = auth.uid()
      AND up.role IN ('admin', 'manager')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    JOIN public.user_profiles up ON om.user_id = up.id
    WHERE om.organization_id = clients.organization_id
      AND om.user_id = auth.uid()
      AND up.role IN ('admin', 'manager')
  )
);

-- DELETE : Admins uniquement
CREATE POLICY "pol_clients_delete_admins"
ON public.clients
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_members om
    JOIN public.user_profiles up ON om.user_id = up.id
    WHERE om.organization_id = clients.organization_id
      AND om.user_id = auth.uid()
      AND up.role = 'admin'
  )
);

-- ============================================
-- 4️⃣ TRIGGER POUR updated_at
-- ============================================

CREATE FUNCTION public.update_clients_updated_at_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_clients_updated_at
BEFORE UPDATE ON public.clients
FOR EACH ROW
EXECUTE FUNCTION public.update_clients_updated_at_trigger_func();

-- ============================================
-- 5️⃣ LIEN CLIENT <-> VÉHICULES
-- ============================================

-- Ajouter une colonne client_id à la table vehicles
ALTER TABLE public.vehicles ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;

-- Index pour performance
CREATE INDEX idx_vehicles_client_id ON public.vehicles(client_id);

-- ============================================
-- 6️⃣ DONNÉES D'EXEMPLE (OPTIONNEL)
-- ============================================

-- Vous pouvez ajouter des clients d'exemple ici si besoin

-- ============================================
-- 7️⃣ VÉRIFICATION ET MESSAGE FINAL
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ TABLE CLIENTS RECRÉÉE ET CONFIGURÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes principales :';
  RAISE NOTICE '   - type (particulier/professionnel)';
  RAISE NOTICE '   - nom, prenom, telephone, email, adresse';
  RAISE NOTICE '   - nom_entreprise, siret (professionnels)';
  RAISE NOTICE '   - taux_tva, appliquer_tva';
  RAISE NOTICE '';
  RAISE NOTICE '✅ 4 RLS policies créées';
  RAISE NOTICE '✅ 4 index créés';
  RAISE NOTICE '✅ Trigger updated_at actif';
  RAISE NOTICE '✅ Colonne client_id ajoutée à vehicles';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Prêt pour la facturation automatique !';
  RAISE NOTICE '========================================';
END $$;
