-- ============================================================================
-- CORRECTION DE LA TABLE NOTES
-- ============================================================================
-- Ce script vérifie et corrige la structure de la table notes
-- pour résoudre l'erreur "Could not find the 'completed' column"
-- ============================================================================

-- 1. Vérifier et ajouter la colonne 'completed' si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'completed'
  ) THEN
    ALTER TABLE notes ADD COLUMN completed BOOLEAN DEFAULT false;
    RAISE NOTICE 'Colonne completed ajoutée à la table notes';
  ELSE
    RAISE NOTICE 'Colonne completed existe déjà';
  END IF;
END $$;

-- 2. Vérifier et ajouter la colonne 'organization_id' si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
    RAISE NOTICE 'Colonne organization_id ajoutée à la table notes';
  ELSE
    RAISE NOTICE 'Colonne organization_id existe déjà';
  END IF;
END $$;

-- 3. Vérifier et ajouter la colonne 'priority' si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'priority'
  ) THEN
    ALTER TABLE notes ADD COLUMN priority TEXT DEFAULT 'medium';
    RAISE NOTICE 'Colonne priority ajoutée à la table notes';
  ELSE
    RAISE NOTICE 'Colonne priority existe déjà';
  END IF;
END $$;

-- 4. Vérifier et ajouter les autres colonnes si elles n'existent pas
DO $$
BEGIN
  -- createdBy
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'createdBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdBy" TEXT;
    RAISE NOTICE 'Colonne createdBy ajoutée';
  END IF;

  -- createdAt
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'createdAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "createdAt" TIMESTAMPTZ DEFAULT NOW();
    RAISE NOTICE 'Colonne createdAt ajoutée';
  END IF;

  -- completedAt
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'completedAt'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedAt" TIMESTAMPTZ;
    RAISE NOTICE 'Colonne completedAt ajoutée';
  END IF;

  -- completedBy
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'completedBy'
  ) THEN
    ALTER TABLE notes ADD COLUMN "completedBy" TEXT;
    RAISE NOTICE 'Colonne completedBy ajoutée';
  END IF;

  -- vehicleId
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'vehicleId'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehicleId" TEXT;
    RAISE NOTICE 'Colonne vehicleId ajoutée';
  END IF;

  -- vehiclePlate
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'vehiclePlate'
  ) THEN
    ALTER TABLE notes ADD COLUMN "vehiclePlate" TEXT;
    RAISE NOTICE 'Colonne vehiclePlate ajoutée';
  END IF;

  -- driverId
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'driverId'
  ) THEN
    ALTER TABLE notes ADD COLUMN "driverId" TEXT;
    RAISE NOTICE 'Colonne driverId ajoutée';
  END IF;

  -- driverName
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'notes'
    AND column_name = 'driverName'
  ) THEN
    ALTER TABLE notes ADD COLUMN "driverName" TEXT;
    RAISE NOTICE 'Colonne driverName ajoutée';
  END IF;
END $$;

-- 5. Vérifier que la table existe, sinon la créer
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

-- 6. Activer RLS si ce n'est pas déjà fait
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- 7. Créer une politique RLS basique si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename = 'notes'
    AND policyname = 'Access notes'
  ) THEN
    CREATE POLICY "Access notes" ON notes
      FOR ALL
      USING (auth.role() = 'authenticated');
    RAISE NOTICE 'Politique RLS créée pour notes';
  END IF;
END $$;

-- 8. Rafraîchir le cache du schéma Supabase
-- Note: Cette commande peut nécessiter des privilèges admin
-- Vous pouvez aussi simplement attendre quelques minutes que le cache se rafraîchisse automatiquement

-- ✅ TERMINÉ
-- Vérifiez maintenant que vous pouvez créer des notes
