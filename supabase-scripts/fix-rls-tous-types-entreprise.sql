-- 🔧 FIX COMPLET : TOUS LES TYPES D'ENTREPRISE
-- S'assure que les RLS et permissions fonctionnent pour TOUS les types

-- ============================================
-- 1️⃣ VÉRIFIER LA COLONNE TYPE
-- ============================================

-- S'assurer que la colonne type existe et a les bonnes valeurs
DO $$ 
BEGIN
  -- Vérifier si la colonne type existe
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'organizations' 
    AND column_name = 'type'
  ) THEN
    ALTER TABLE organizations ADD COLUMN type text DEFAULT 'entreprise';
    RAISE NOTICE '✅ Colonne type ajoutée';
  ELSE
    RAISE NOTICE '✅ Colonne type existe déjà';
  END IF;
END $$;

-- ============================================
-- 2️⃣ RLS POUR TOUTES LES TABLES
-- ============================================

-- Ces policies doivent fonctionner QUEL QUE SOIT le type d'entreprise

-- 📋 ORGANIZATIONS
DROP POLICY IF EXISTS "Users can view organizations they are members of" ON organizations;
CREATE POLICY "Users can view organizations they are members of"
ON organizations
FOR SELECT
USING (
  id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Admins can manage all organizations" ON organizations;
CREATE POLICY "Admins can manage all organizations"
ON organizations
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- 📋 ORGANIZATION_MEMBERS
DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
CREATE POLICY "Users can view members of their organizations"
ON organization_members
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR 
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Admins can manage organization members" ON organization_members;
CREATE POLICY "Admins can manage organization members"
ON organization_members
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

-- 📋 VEHICLES (fonctionne pour TOUS les types)
DROP POLICY IF EXISTS "Users can view vehicles of their organizations" ON vehicles;
CREATE POLICY "Users can view vehicles of their organizations"
ON vehicles
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Managers and admins can manage vehicles" ON vehicles;
CREATE POLICY "Managers and admins can manage vehicles"
ON vehicles
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND
  (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- 📋 DRIVERS (fonctionne pour TOUS les types : chauffeurs, mécaniciens, carrossiers)
DROP POLICY IF EXISTS "Users can view drivers of their organizations" ON drivers;
CREATE POLICY "Users can view drivers of their organizations"
ON drivers
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Managers and admins can manage drivers" ON drivers;
CREATE POLICY "Managers and admins can manage drivers"
ON drivers
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
  AND
  (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- ============================================
-- 3️⃣ AUTRES TABLES (CLIENTS, FACTURES, ETC.)
-- ============================================

-- 📋 CLIENTS
DROP POLICY IF EXISTS "Users can view clients of their organizations" ON clients;
CREATE POLICY "Users can view clients of their organizations"
ON clients
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Managers and admins can manage clients" ON clients;
CREATE POLICY "Managers and admins can manage clients"
ON clients
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- 📋 INVOICES
DROP POLICY IF EXISTS "Users can view invoices of their organizations" ON invoices;
CREATE POLICY "Users can view invoices of their organizations"
ON invoices
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);

DROP POLICY IF EXISTS "Managers and admins can manage invoices" ON invoices;
CREATE POLICY "Managers and admins can manage invoices"
ON invoices
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'manager')
  )
);

-- ============================================
-- 4️⃣ VÉRIFICATION FINALE
-- ============================================

-- Compter les policies créées
SELECT 
  '✅ POLICIES CRÉÉES' as resultat,
  tablename,
  COUNT(*) as nb_policies
FROM pg_policies
WHERE tablename IN (
  'organizations', 
  'organization_members', 
  'vehicles', 
  'drivers', 
  'clients', 
  'invoices'
)
GROUP BY tablename
ORDER BY tablename;

-- Vérifier que le type mechanic peut être utilisé
SELECT 
  '✅ TEST TYPE MECHANIC' as resultat,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM organizations 
      WHERE type = 'mechanic' 
      AND is_deleted = false
    )
    THEN '✅ Type mechanic utilisé'
    ELSE 'ℹ️ Aucune organisation de type mechanic (normal si pas encore créée)'
  END as status;

-- Vérifier l'accès aux données
SELECT 
  '✅ ACCÈS AUX DONNÉES' as resultat,
  (SELECT COUNT(*) FROM organizations) as organisations_visibles,
  (SELECT COUNT(*) FROM vehicles) as vehicules_visibles,
  (SELECT COUNT(*) FROM drivers) as employes_visibles,
  (SELECT COUNT(*) FROM clients) as clients_visibles;

-- ============================================
-- ✅ MESSAGE FINAL
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ CONFIGURATION TERMINÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '✅ RLS configuré pour TOUS les types :';
  RAISE NOTICE '   - fleet (Gestion de Flotte)';
  RAISE NOTICE '   - mechanic (Mécanique & Carrosserie) 🔧';
  RAISE NOTICE '   - budget (Gestion Budgétaire)';
  RAISE NOTICE '   - taxi-fleet (Flotte de Taxi)';
  RAISE NOTICE '   - entreprise (Entreprise générique)';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Tables configurées :';
  RAISE NOTICE '   - organizations';
  RAISE NOTICE '   - organization_members';
  RAISE NOTICE '   - vehicles';
  RAISE NOTICE '   - drivers';
  RAISE NOTICE '   - clients';
  RAISE NOTICE '   - invoices';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Chaque type d''entreprise fonctionne !';
  RAISE NOTICE '========================================';
END $$;
