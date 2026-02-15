-- ============================================================================
-- CORRECTION RAPIDE : TABLE NOTES ET SÉLECTION PRIORITÉ
-- ============================================================================
-- Ce script corrige uniquement les problèmes critiques pour créer des notes
-- ============================================================================

-- 1. Vérifier et corriger la structure de la table notes
DO $$
BEGIN
  -- Ajouter completed si manquant
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completed'
  ) THEN
    ALTER TABLE notes ADD COLUMN completed BOOLEAN DEFAULT false;
  END IF;

  -- Ajouter organization_id si manquant
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
  END IF;

  -- Ajouter priority si manquant
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'priority'
  ) THEN
    ALTER TABLE notes ADD COLUMN priority TEXT DEFAULT 'medium';
  END IF;

  -- Ajouter description si manquant (COLONNE CRITIQUE)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'description'
  ) THEN
    ALTER TABLE notes ADD COLUMN description TEXT;
  END IF;

  -- Ajouter les autres colonnes si manquantes
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'createdBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdBy" TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'createdAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdAt" TIMESTAMPTZ DEFAULT NOW();
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completedAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedAt" TIMESTAMPTZ;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completedBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedBy" TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'vehicleId'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehicleId" TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'vehiclePlate'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehiclePlate" TEXT;
  END IF;
END $$;

-- 2. S'assurer que la table existe avec la bonne structure
CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT false,
  priority TEXT DEFAULT 'medium',
  "createdBy" TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "completedAt" TIMESTAMPTZ,
  "completedBy" TEXT,
  "vehicleId" TEXT,
  "vehiclePlate" TEXT,
  "driverId" TEXT,
  "driverName" TEXT
);

-- 3. Activer RLS
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- 4. Créer une politique RLS simple si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'notes'
  ) THEN
    CREATE POLICY "Access notes" ON notes
      FOR ALL
      USING (auth.role() = 'authenticated');
  END IF;
END $$;

-- ✅ TERMINÉ
-- Rafraîchissez votre application et essayez de créer une note
