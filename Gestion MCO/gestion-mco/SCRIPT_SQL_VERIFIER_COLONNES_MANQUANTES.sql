-- ============================================
-- SCRIPT SQL POUR VÉRIFIER ET AJOUTER LES COLONNES MANQUANTES
-- Basé sur l'analyse du code
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier les colonnes utilisées dans le code
-- ============================================

-- Colonnes utilisées dans DataContext.tsx pour interventions SELECT
-- id, vehicule_id, type, description, lieu, organization_id, created_at, cout, factures, pieces_changees

-- Colonnes utilisées dans MaintenanceManager.tsx pour interventions INSERT
-- organization_id, client_id, vehicule_id, vehiculeId, type, date, kilometrage, description, lieu, pieces, cout, cout_total, factures, status, priority, prestations_json

-- ============================================
-- PARTIE 2: Ajouter les colonnes manquantes pour interventions
-- ============================================

-- client_id (utilisé dans INSERT)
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
    
    RAISE NOTICE 'Colonne client_id ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne client_id existe déjà dans la table interventions';
  END IF;
END $$;

-- kilometrage (utilisé dans INSERT)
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
    
    RAISE NOTICE 'Colonne kilometrage ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne kilometrage existe déjà dans la table interventions';
  END IF;
END $$;

-- pieces (utilisé dans INSERT)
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
    
    RAISE NOTICE 'Colonne pieces ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne pieces existe déjà dans la table interventions';
  END IF;
END $$;

-- cout_total (utilisé dans INSERT)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'cout_total'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN cout_total NUMERIC(10, 2);
    
    RAISE NOTICE 'Colonne cout_total ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne cout_total existe déjà dans la table interventions';
  END IF;
END $$;

-- priority (utilisé dans INSERT)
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
    
    RAISE NOTICE 'Colonne priority ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne priority existe déjà dans la table interventions';
  END IF;
END $$;

-- prestations_json (utilisé dans INSERT)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'prestations_json'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN prestations_json JSONB;
    
    RAISE NOTICE 'Colonne prestations_json ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne prestations_json existe déjà dans la table interventions';
  END IF;
END $$;

-- pieces_changees (utilisé dans SELECT - peut être différent de pieces)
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
    
    RAISE NOTICE 'Colonne pieces_changees ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne pieces_changees existe déjà dans la table interventions';
  END IF;
END $$;

-- ============================================
-- PARTIE 3: Vérification finale
-- ============================================

-- Afficher toutes les colonnes de interventions
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
ORDER BY ordinal_position;

-- ============================================
-- PARTIE 4: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script ajoute toutes les colonnes utilisées dans le code
-- Exécutez-le puis attendez 30-60 secondes
-- Videz le cache du navigateur et rechargez la page
-- ============================================
