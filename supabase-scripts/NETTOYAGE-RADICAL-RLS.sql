-- 🔥 NETTOYAGE RADICAL : SUPPRIMER TOUTES LES POLICIES EN DOUBLE
-- Ce script nettoie et recrée des RLS policies STRICTES

-- ============================================
-- 1️⃣ DÉSACTIVER RLS TEMPORAIREMENT
-- ============================================

ALTER TABLE vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE drivers DISABLE ROW LEVEL SECURITY;
ALTER TABLE clients DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 2️⃣ SUPPRIMER TOUTES LES POLICIES EXISTANTES
-- ============================================

-- Vehicles
DROP POLICY IF EXISTS "Access vehicles" ON vehicles;
DROP POLICY IF EXISTS "Enable all access for authenticated users on vehicles" ON vehicles;
DROP POLICY IF EXISTS "Managers and admins can manage vehicles" ON vehicles;
DROP POLICY IF EXISTS "Users can delete vehicles in their organization" ON vehicles;
DROP POLICY IF EXISTS "Users can insert vehicles in their organization" ON vehicles;
DROP POLICY IF EXISTS "Users can update vehicles in their organization" ON vehicles;
DROP POLICY IF EXISTS "Users can view vehicles in their organization" ON vehicles;
DROP POLICY IF EXISTS "Users can view vehicles of their organizations" ON vehicles;
DROP POLICY IF EXISTS "vehicles_delete" ON vehicles;
DROP POLICY IF EXISTS "vehicles_delete_policy" ON vehicles;
DROP POLICY IF EXISTS "vehicles_insert" ON vehicles;
DROP POLICY IF EXISTS "vehicles_insert_policy" ON vehicles;
DROP POLICY IF EXISTS "vehicles_select" ON vehicles;
DROP POLICY IF EXISTS "vehicles_select_policy" ON vehicles;
DROP POLICY IF EXISTS "vehicles_update" ON vehicles;
DROP POLICY IF EXISTS "vehicles_update_policy" ON vehicles;

-- Drivers
DROP POLICY IF EXISTS "Access drivers" ON drivers;
DROP POLICY IF EXISTS "Enable all access for authenticated users on drivers" ON drivers;
DROP POLICY IF EXISTS "Managers and admins can manage drivers" ON drivers;
DROP POLICY IF EXISTS "Users can delete drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can insert drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can update drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can view drivers in their organization" ON drivers;
DROP POLICY IF EXISTS "Users can view drivers of their organizations" ON drivers;
DROP POLICY IF EXISTS "drivers_delete" ON drivers;
DROP POLICY IF EXISTS "drivers_delete_policy" ON drivers;
DROP POLICY IF EXISTS "drivers_insert" ON drivers;
DROP POLICY IF EXISTS "drivers_insert_policy" ON drivers;
DROP POLICY IF EXISTS "drivers_select" ON drivers;
DROP POLICY IF EXISTS "drivers_select_policy" ON drivers;
DROP POLICY IF EXISTS "drivers_update" ON drivers;
DROP POLICY IF EXISTS "drivers_update_policy" ON drivers;

-- Clients
DROP POLICY IF EXISTS "Access clients" ON clients;
DROP POLICY IF EXISTS "Managers and admins can manage clients" ON clients;
DROP POLICY IF EXISTS "Users can view clients of their organizations" ON clients;
DROP POLICY IF EXISTS "clients_delete" ON clients;
DROP POLICY IF EXISTS "clients_insert" ON clients;
DROP POLICY IF EXISTS "clients_select" ON clients;
DROP POLICY IF EXISTS "clients_update" ON clients;

-- ============================================
-- 3️⃣ CRÉER DES POLICIES STRICTES ET PROPRES
-- ============================================

-- 🚗 VEHICLES
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- SELECT : Voir seulement les véhicules de ses organisations
CREATE POLICY "rls_vehicles_select"
ON vehicles FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- INSERT : Managers/Admins peuvent ajouter dans leurs organisations
CREATE POLICY "rls_vehicles_insert"
ON vehicles FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- UPDATE : Managers/Admins peuvent modifier dans leurs organisations
CREATE POLICY "rls_vehicles_update"
ON vehicles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- DELETE : Admins peuvent supprimer dans leurs organisations
CREATE POLICY "rls_vehicles_delete"
ON vehicles FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- 👤 DRIVERS
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- SELECT
CREATE POLICY "rls_drivers_select"
ON drivers FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- INSERT
CREATE POLICY "rls_drivers_insert"
ON drivers FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- UPDATE
CREATE POLICY "rls_drivers_update"
ON drivers FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- DELETE
CREATE POLICY "rls_drivers_delete"
ON drivers FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- 👥 CLIENTS
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- SELECT
CREATE POLICY "rls_clients_select"
ON clients FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- INSERT
CREATE POLICY "rls_clients_insert"
ON clients FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- UPDATE
CREATE POLICY "rls_clients_update"
ON clients FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- DELETE
CREATE POLICY "rls_clients_delete"
ON clients FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  AND organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

-- ============================================
-- 4️⃣ VÉRIFICATION
-- ============================================

SELECT 
  '✅ NETTOYAGE TERMINÉ' as resultat,
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename IN ('vehicles', 'drivers', 'clients')
GROUP BY tablename
ORDER BY tablename;

-- ============================================
-- ✅ RÉSULTAT ATTENDU
-- ============================================
-- vehicles  : 4 policies
-- drivers   : 4 policies
-- clients   : 4 policies
--
-- 🔒 Chaque utilisateur ne voit QUE les données de ses organisations !
-- 🔒 Pas de "Enable all access" → Sécurité stricte !
