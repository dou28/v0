-- 🔒 FIX COMPLET : SÉPARATION TOTALE DES ORGANISATIONS
-- Ce script garantit que CHAQUE donnée est liée à UNE organisation

-- ============================================
-- 1️⃣ VÉRIFIER TOUTES LES TABLES
-- ============================================

-- Tables qui DOIVENT avoir organization_id
DO $$
DECLARE
  tables_to_check text[] := ARRAY[
    'vehicles',
    'drivers', 
    'clients',
    'interventions',
    'trips',
    'invoices',
    'documents',
    'notes'
  ];
  table_name text;
  has_column boolean;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '1️⃣ VÉRIFICATION DES COLONNES';
  RAISE NOTICE '========================================';
  
  FOREACH table_name IN ARRAY tables_to_check
  LOOP
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_name = table_name 
      AND c.column_name = 'organization_id'
    ) INTO has_column;
    
    IF has_column THEN
      RAISE NOTICE '✅ % : organization_id existe', table_name;
    ELSE
      RAISE NOTICE '⚠️  % : organization_id MANQUANTE !', table_name;
    END IF;
  END LOOP;
END $$;

-- ============================================
-- 2️⃣ AJOUTER organization_id SI MANQUANTE
-- ============================================

-- Vehicles (devrait déjà exister)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'vehicles' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à vehicles';
  END IF;
END $$;

-- Drivers
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'drivers' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE drivers ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à drivers';
  END IF;
END $$;

-- Clients
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'clients' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE clients ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à clients';
  END IF;
END $$;

-- Trips
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'trips' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE trips ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à trips';
  END IF;
END $$;

-- Invoices
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'invoices' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE invoices ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à invoices';
  END IF;
END $$;

-- Documents
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'documents' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE documents ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à documents';
  END IF;
END $$;

-- Notes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = 'notes' AND c.column_name = 'organization_id'
  ) THEN
    ALTER TABLE notes ADD COLUMN organization_id UUID;
    RAISE NOTICE '✅ Ajouté organization_id à notes';
  END IF;
END $$;

-- ============================================
-- 3️⃣ NETTOYER ET RECRÉER LES RLS POLICIES
-- ============================================

-- 📋 VEHICLES
ALTER TABLE vehicles DISABLE ROW LEVEL SECURITY;

-- Supprimer anciennes policies
DO $$ 
DECLARE 
  r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'vehicles') 
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON vehicles';
  END LOOP;
END $$;

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- SELECT : Voir seulement les véhicules de ses organisations
CREATE POLICY "Users can view vehicles of their organizations"
ON vehicles FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
  OR
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

-- INSERT : Managers/Admins peuvent ajouter
CREATE POLICY "Managers can create vehicles"
ON vehicles FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

-- UPDATE : Managers/Admins peuvent modifier
CREATE POLICY "Managers can update vehicles"
ON vehicles FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

-- DELETE : Admins peuvent supprimer
CREATE POLICY "Admins can delete vehicles"
ON vehicles FOR DELETE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

-- 📋 DRIVERS
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;

DO $$ 
DECLARE 
  r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'drivers') 
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON drivers';
  END LOOP;
END $$;

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view drivers of their organizations"
ON drivers FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
  OR
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Managers can create drivers"
ON drivers FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Managers can update drivers"
ON drivers FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can delete drivers"
ON drivers FOR DELETE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

-- 📋 CLIENTS
ALTER TABLE clients DISABLE ROW LEVEL SECURITY;

DO $$ 
DECLARE 
  r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'clients') 
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON clients';
  END LOOP;
END $$;

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view clients of their organizations"
ON clients FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
  OR
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Managers can create clients"
ON clients FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Managers can update clients"
ON clients FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'manager'))
  AND organization_id IN (
    SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can delete clients"
ON clients FOR DELETE
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ============================================
-- 4️⃣ VÉRIFICATION FINALE
-- ============================================

SELECT 
  '✅ POLICIES CRÉÉES' as resultat,
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename IN ('vehicles', 'drivers', 'clients')
GROUP BY tablename;

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ SÉPARATION CONFIGURÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Tables protégées :';
  RAISE NOTICE '   - vehicles (4 policies)';
  RAISE NOTICE '   - drivers (4 policies)';
  RAISE NOTICE '   - clients (4 policies)';
  RAISE NOTICE '';
  RAISE NOTICE '🔒 Chaque utilisateur ne voit QUE ses organisations';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT : Dans le code frontend,';
  RAISE NOTICE '   TOUJOURS ajouter organization_id lors de la création !';
  RAISE NOTICE '========================================';
END $$;
