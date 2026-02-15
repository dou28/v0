-- ============================================
-- SCRIPT SQL COMPLET POUR CORRIGER TOUTES LES ERREURS
-- Généré le 24/01/2026
-- Ce script corrige :
-- 1. Les colonnes manquantes pour interventions
-- 2. La colonne type pour clients
-- 3. Les politiques RLS pour clients et interventions
-- 4. La contrainte NOT NULL sur vehicule_id
-- ============================================

-- ============================================
-- PARTIE 1: Ajouter les colonnes manquantes
-- ============================================

-- Ajouter la colonne 'date' à la table 'interventions'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'date'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN date TEXT;
    
    RAISE NOTICE 'Colonne date ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne date existe déjà dans la table interventions';
  END IF;
END $$;

-- Ajouter la colonne 'status' à la table 'interventions'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'status'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN status TEXT DEFAULT 'scheduled';
    
    RAISE NOTICE 'Colonne status ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne status existe déjà dans la table interventions';
  END IF;
END $$;

-- Ajouter la colonne 'organization_id' à la table 'interventions'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
    
    RAISE NOTICE 'Colonne organization_id ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne organization_id existe déjà dans la table interventions';
  END IF;
END $$;

-- Ajouter la colonne 'type' à la table 'interventions'
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'type'
  ) THEN
    ALTER TABLE public.interventions 
    ADD COLUMN type TEXT;
    
    RAISE NOTICE 'Colonne type ajoutée à la table interventions';
  ELSE
    RAISE NOTICE 'Colonne type existe déjà dans la table interventions';
  END IF;
END $$;

-- Ajouter/modifier la colonne 'vehicule_id' à la table 'interventions'
-- Si elle existe et est NOT NULL, la rendre nullable
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'vehicule_id'
  ) THEN
    -- Colonne n'existe pas, la créer comme nullable
    ALTER TABLE public.interventions 
    ADD COLUMN vehicule_id UUID;
    
    RAISE NOTICE 'Colonne vehicule_id ajoutée à la table interventions (nullable)';
  ELSE
    -- Colonne existe, vérifier si elle est NOT NULL et la rendre nullable si nécessaire
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = 'vehicule_id'
      AND is_nullable = 'NO'
    ) THEN
      -- Rendre la colonne nullable pour éviter les erreurs "not-null constraint"
      ALTER TABLE public.interventions 
      ALTER COLUMN vehicule_id DROP NOT NULL;
      
      RAISE NOTICE 'Colonne vehicule_id modifiée pour permettre NULL (contrainte NOT NULL supprimée)';
    ELSE
      RAISE NOTICE 'Colonne vehicule_id existe déjà dans la table interventions (déjà nullable)';
    END IF;
  END IF;
END $$;

-- Ajouter la colonne 'type' à la table 'clients' si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'clients' 
    AND column_name = 'type'
  ) THEN
    ALTER TABLE public.clients 
    ADD COLUMN type TEXT DEFAULT 'particulier' CHECK (type IN ('particulier', 'professionnel'));
    
    RAISE NOTICE 'Colonne type ajoutée à la table clients';
  ELSE
    RAISE NOTICE 'Colonne type existe déjà dans la table clients';
  END IF;
END $$;

-- ============================================
-- PARTIE 2: Corriger les politiques RLS
-- ============================================

-- 1. Activer RLS sur les tables si ce n'est pas déjà fait
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- 2. Supprimer les anciennes politiques (si elles existent)
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.interventions;

-- 3. Créer les politiques RLS pour clients (FOR ALL = SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 4. Créer les politiques RLS pour interventions (FOR ALL = SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- PARTIE 3: Vérification
-- ============================================

-- Vérification des colonnes créées
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('interventions', 'clients')
  AND column_name IN ('date', 'status', 'organization_id', 'type', 'vehicule_id')
ORDER BY table_name, column_name;

-- Vérification des politiques RLS créées
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 4: Rafraîchir le cache Supabase
-- ============================================

-- IMPORTANT: Cette commande force Supabase à recharger le schéma dans son cache
NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après l'exécution :
-- 1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse
-- 2. Rechargez complètement la page (Ctrl+Shift+R ou Cmd+Shift+R)
-- 3. Relancez le diagnostic pour vérifier que tout fonctionne
-- ============================================
