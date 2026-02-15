-- 🔧 CORRECTION : Structure table interventions
-- Assure que la table a la bonne structure pour l'application

-- ============================================
-- 1️⃣ VÉRIFIER ET AJOUTER LES COLONNES MANQUANTES
-- ============================================

DO $$
BEGIN
    -- Ajouter organization_id si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='organization_id'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
        CREATE INDEX IF NOT EXISTS idx_interventions_org_id ON public.interventions(organization_id);
    END IF;

    -- Ajouter vehiculeId (camelCase) si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='vehiculeId'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN "vehiculeId" TEXT;
    END IF;

    -- Ajouter date si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='date'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN date TEXT;
    END IF;

    -- Ajouter lieu si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='lieu'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN lieu TEXT;
    END IF;

    -- Ajouter type si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='type'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN type TEXT;
    END IF;

    -- Ajouter description si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='description'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN description TEXT;
    END IF;

    -- Ajouter cout si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='cout'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN cout NUMERIC DEFAULT 0;
    END IF;

    -- Ajouter pieces si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='pieces'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN pieces TEXT;
    END IF;

    -- Ajouter kilometrage si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='kilometrage'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN kilometrage INTEGER DEFAULT 0;
    END IF;

    -- Ajouter factures (JSONB) si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='factures'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN factures JSONB DEFAULT '[]'::jsonb;
    END IF;

    -- Ajouter status si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='status'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN status TEXT DEFAULT 'scheduled';
    END IF;

    -- Ajouter priority si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='priority'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN priority TEXT DEFAULT 'medium';
    END IF;

    -- Ajouter created_at si manquant
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='created_at'
    ) THEN
        ALTER TABLE public.interventions ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- ============================================
-- 2️⃣ MIGRER LES DONNÉES SI COLONNES ANCIENNES EXISTENT
-- ============================================

DO $$
BEGIN
    -- Si vehicule_id existe, copier vers vehiculeId
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='vehicule_id'
    ) THEN
        UPDATE public.interventions SET "vehiculeId" = vehicule_id::TEXT WHERE "vehiculeId" IS NULL;
    END IF;

    -- Si cout_total existe, copier vers cout
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='cout_total'
    ) THEN
        UPDATE public.interventions SET cout = cout_total WHERE cout IS NULL OR cout = 0;
    END IF;

    -- Si pieces_requises existe, copier vers pieces
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='interventions' AND column_name='pieces_requises'
    ) THEN
        UPDATE public.interventions SET pieces = pieces_requises WHERE pieces IS NULL;
    END IF;
END $$;

-- ============================================
-- 3️⃣ ACTIVER RLS SI PAS DÉJÀ ACTIVÉ
-- ============================================

ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4️⃣ CRÉER/RECRÉER LES POLICIES
-- ============================================

-- Supprimer les anciennes policies
DROP POLICY IF EXISTS "Enable read access for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable insert for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable update for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Enable delete for organization members" ON public.interventions;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Users can view interventions of their organizations" ON public.interventions;
DROP POLICY IF EXISTS "Managers can create interventions" ON public.interventions;
DROP POLICY IF EXISTS "Managers can update interventions" ON public.interventions;
DROP POLICY IF EXISTS "Admins can delete interventions" ON public.interventions;

-- Créer les nouvelles policies (simples pour commencer)
CREATE POLICY "Enable all for authenticated users" ON public.interventions 
FOR ALL 
USING (auth.role() = 'authenticated') 
WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- 5️⃣ VÉRIFICATION
-- ============================================

SELECT 
  '✅ COLONNES PRÉSENTES' as resultat,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'interventions'
  AND column_name IN ('id', 'organization_id', 'vehiculeId', 'date', 'lieu', 'type', 'description', 'cout', 'pieces', 'kilometrage', 'factures', 'status', 'priority', 'created_at')
ORDER BY column_name;

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ TABLE interventions CORRIGÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Colonnes confirmées :';
  RAISE NOTICE '   ✅ organization_id';
  RAISE NOTICE '   ✅ vehiculeId (camelCase)';
  RAISE NOTICE '   ✅ date, lieu, type';
  RAISE NOTICE '   ✅ description, cout, pieces';
  RAISE NOTICE '   ✅ kilometrage, factures';
  RAISE NOTICE '   ✅ status, priority';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 RLS activé avec policy permissive';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Rechargez l''application !';
  RAISE NOTICE '========================================';
END $$;
