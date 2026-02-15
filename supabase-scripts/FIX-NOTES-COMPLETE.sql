-- ============================================================================
-- CORRECTION COMPLÈTE DE LA TABLE NOTES
-- ============================================================================
-- Ce script vérifie et ajoute TOUTES les colonnes nécessaires à la table notes
-- pour résoudre l'erreur "Could not find the 'description' column"
-- ============================================================================

-- 1. S'assurer que la table notes existe avec toutes les colonnes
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

-- 2. Ajouter toutes les colonnes manquantes une par une
DO $$
BEGIN
  -- organization_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
    RAISE NOTICE 'Colonne organization_id ajoutée';
  END IF;

  -- title
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'title'
  ) THEN
    ALTER TABLE notes ADD COLUMN title TEXT NOT NULL DEFAULT '';
    RAISE NOTICE 'Colonne title ajoutée';
  END IF;

  -- description (COLONNE MANQUANTE QUI CAUSE L'ERREUR)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'description'
  ) THEN
    ALTER TABLE notes ADD COLUMN description TEXT;
    RAISE NOTICE 'Colonne description ajoutée';
  END IF;

  -- completed
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completed'
  ) THEN
    ALTER TABLE notes ADD COLUMN completed BOOLEAN DEFAULT false;
    RAISE NOTICE 'Colonne completed ajoutée';
  END IF;

  -- priority
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'priority'
  ) THEN
    ALTER TABLE notes ADD COLUMN priority TEXT DEFAULT 'medium';
    RAISE NOTICE 'Colonne priority ajoutée';
  END IF;

  -- createdBy
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'createdBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdBy" TEXT;
    RAISE NOTICE 'Colonne createdBy ajoutée';
  END IF;

  -- createdAt
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'createdAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdAt" TIMESTAMPTZ DEFAULT NOW();
    RAISE NOTICE 'Colonne createdAt ajoutée';
  END IF;

  -- completedAt
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completedAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedAt" TIMESTAMPTZ;
    RAISE NOTICE 'Colonne completedAt ajoutée';
  END IF;

  -- completedBy
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'completedBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedBy" TEXT;
    RAISE NOTICE 'Colonne completedBy ajoutée';
  END IF;

  -- vehicleId
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'vehicleId'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehicleId" TEXT;
    RAISE NOTICE 'Colonne vehicleId ajoutée';
  END IF;

  -- vehiclePlate
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'vehiclePlate'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehiclePlate" TEXT;
    RAISE NOTICE 'Colonne vehiclePlate ajoutée';
  END IF;

  -- driverId
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'driverId'
  ) THEN
    ALTER TABLE notes ADD COLUMN "driverId" TEXT;
    RAISE NOTICE 'Colonne driverId ajoutée';
  END IF;

  -- driverName
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'notes' AND column_name = 'driverName'
  ) THEN
    ALTER TABLE notes ADD COLUMN "driverName" TEXT;
    RAISE NOTICE 'Colonne driverName ajoutée';
  END IF;
END $$;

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
    RAISE NOTICE 'Politique RLS créée pour notes';
  END IF;
END $$;

-- 5. Vérifier la structure finale
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notes'
ORDER BY ordinal_position;

-- ✅ TERMINÉ
-- Toutes les colonnes nécessaires sont maintenant présentes
-- Attendez 1-2 minutes pour que le cache Supabase se rafraîchisse
-- Ou rechargez votre application
