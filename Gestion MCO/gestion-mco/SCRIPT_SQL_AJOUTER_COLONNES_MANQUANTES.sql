-- ============================================
-- SCRIPT SQL POUR AJOUTER TOUTES LES COLONNES MANQUANTES
-- ============================================
-- Basé sur les colonnes demandées dans SELECT et INSERT
-- ============================================

-- Colonnes pour SELECT : pieces_changees
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'pieces_changees'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN pieces_changees TEXT;
    RAISE NOTICE 'Colonne pieces_changees créée';
  ELSE
    RAISE NOTICE 'Colonne pieces_changees existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : client_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'client_id'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;
    RAISE NOTICE 'Colonne client_id créée';
  ELSE
    RAISE NOTICE 'Colonne client_id existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : kilometrage
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'kilometrage'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN kilometrage INTEGER DEFAULT 0;
    RAISE NOTICE 'Colonne kilometrage créée';
  ELSE
    RAISE NOTICE 'Colonne kilometrage existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : pieces
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'pieces'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN pieces TEXT;
    RAISE NOTICE 'Colonne pieces créée';
  ELSE
    RAISE NOTICE 'Colonne pieces existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : cout_total
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'cout_total'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN cout_total NUMERIC DEFAULT 0;
    RAISE NOTICE 'Colonne cout_total créée';
  ELSE
    RAISE NOTICE 'Colonne cout_total existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : priority
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'priority'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN priority TEXT DEFAULT 'medium';
    RAISE NOTICE 'Colonne priority créée';
  ELSE
    RAISE NOTICE 'Colonne priority existe déjà';
  END IF;
END $$;

-- Colonnes pour INSERT : prestations_json
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'prestations_json'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN prestations_json JSONB DEFAULT '[]'::jsonb;
    RAISE NOTICE 'Colonne prestations_json créée';
  ELSE
    RAISE NOTICE 'Colonne prestations_json existe déjà';
  END IF;
END $$;

-- Vérification finale : toutes les colonnes demandées
SELECT 
  c.column_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = c.column_name
    ) THEN '✅ Existe'
    ELSE '❌ MANQUANTE'
  END as statut
FROM (VALUES 
  -- SELECT
  ('id'), ('vehicule_id'), ('type'), ('description'), ('lieu'),
  ('organization_id'), ('created_at'), ('cout'), ('factures'), ('pieces_changees'),
  -- INSERT
  ('client_id'), ('kilometrage'), ('pieces'), ('cout_total'), ('status'), 
  ('priority'), ('prestations_json')
) AS c(column_name)
ORDER BY statut, column_name;

-- Rafraîchir le schéma Supabase
NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
