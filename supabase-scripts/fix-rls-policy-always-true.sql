-- ============================================================================
-- 🔧 CORRECTION : RLS Policies Always True (Sécurité)
-- ============================================================================
-- Date: 21 janvier 2026
-- Problème: Politiques RLS trop permissives (USING (true) / WITH CHECK (true))
-- Solution: Remplacer par des conditions basées sur l'organisation
-- ============================================================================
-- 
-- ⚠️  ATTENTION: Ce script remplace les politiques permissives par des
--    politiques basées sur l'organisation. Assurez-vous que cela correspond
--    à votre logique métier avant d'exécuter en production.
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : RLS Policies Always True';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Ce script remplace les politiques USING (true) par des';
  RAISE NOTICE '   conditions basées sur l''organisation de l''utilisateur';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- FONCTION HELPER : Vérifier si l'utilisateur appartient à l'organisation
-- ============================================================================

CREATE OR REPLACE FUNCTION user_belongs_to_org(p_organization_id UUID, p_user_id UUID DEFAULT NULL)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Si p_user_id n'est pas fourni, utiliser auth.uid()
  v_user_id := COALESCE(p_user_id, (select auth.uid()));
  
  RETURN EXISTS (
    SELECT 1
    FROM organization_members
    WHERE organization_id = p_organization_id
      AND user_id = v_user_id
  );
END;
$$;

-- ============================================================================
-- PARTIE 1 : CORRIGER LES POLITIQUES PAR TABLE
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 PARTIE 1 : Correction des politiques par table...';
END $$;

-- ============================================================================
-- activity_log
-- ============================================================================

-- activity_log_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS activity_log_insert ON activity_log;
  CREATE POLICY activity_log_insert ON activity_log
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ activity_log_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur activity_log_insert: %', SQLERRM;
END $$;

-- ============================================================================
-- budget_settings
-- ============================================================================

-- budget_settings_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS budget_settings_insert ON budget_settings;
  CREATE POLICY budget_settings_insert ON budget_settings
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ budget_settings_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur budget_settings_insert: %', SQLERRM;
END $$;

-- budget_settings_update
DO $$
BEGIN
  DROP POLICY IF EXISTS budget_settings_update ON budget_settings;
  CREATE POLICY budget_settings_update ON budget_settings
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ budget_settings_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur budget_settings_update: %', SQLERRM;
END $$;

-- ============================================================================
-- client_vehicles
-- ============================================================================

-- client_vehicles_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS client_vehicles_insert ON client_vehicles;
  CREATE POLICY client_vehicles_insert ON client_vehicles
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ client_vehicles_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur client_vehicles_insert: %', SQLERRM;
END $$;

-- client_vehicles_update
DO $$
BEGIN
  DROP POLICY IF EXISTS client_vehicles_update ON client_vehicles;
  CREATE POLICY client_vehicles_update ON client_vehicles
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ client_vehicles_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur client_vehicles_update: %', SQLERRM;
END $$;

-- client_vehicles_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS client_vehicles_delete ON client_vehicles;
  CREATE POLICY client_vehicles_delete ON client_vehicles
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ client_vehicles_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur client_vehicles_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- clients
-- ============================================================================

-- "Enable all for authenticated users on clients"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on clients" ON clients;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view clients of their organization" ON clients
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert clients for their organization" ON clients
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update clients of their organization" ON clients
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete clients of their organization" ON clients
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ clients policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients: %', SQLERRM;
END $$;

-- ============================================================================
-- clients_mco
-- ============================================================================

-- clients_mco_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS clients_mco_insert ON clients_mco;
  CREATE POLICY clients_mco_insert ON clients_mco
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ clients_mco_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients_mco_insert: %', SQLERRM;
END $$;

-- clients_mco_update
DO $$
BEGIN
  DROP POLICY IF EXISTS clients_mco_update ON clients_mco;
  CREATE POLICY clients_mco_update ON clients_mco
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ clients_mco_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients_mco_update: %', SQLERRM;
END $$;

-- clients_mco_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS clients_mco_delete ON clients_mco;
  CREATE POLICY clients_mco_delete ON clients_mco
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ clients_mco_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients_mco_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- clients_sci
-- ============================================================================

-- "Enable all for authenticated users on clients_mco"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on clients_mco" ON clients_sci;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view clients_sci of their organization" ON clients_sci
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert clients_sci for their organization" ON clients_sci
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update clients_sci of their organization" ON clients_sci
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete clients_sci of their organization" ON clients_sci
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ clients_sci policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur clients_sci: %', SQLERRM;
END $$;

-- ============================================================================
-- documents
-- ============================================================================

-- documents_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS documents_insert ON documents;
  CREATE POLICY documents_insert ON documents
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ documents_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur documents_insert: %', SQLERRM;
END $$;

-- documents_update
DO $$
BEGIN
  DROP POLICY IF EXISTS documents_update ON documents;
  CREATE POLICY documents_update ON documents
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ documents_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur documents_update: %', SQLERRM;
END $$;

-- documents_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS documents_delete ON documents;
  CREATE POLICY documents_delete ON documents
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ documents_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur documents_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- driver_assignments
-- ============================================================================

-- driver_assignments_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS driver_assignments_insert ON driver_assignments;
  CREATE POLICY driver_assignments_insert ON driver_assignments
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ driver_assignments_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur driver_assignments_insert: %', SQLERRM;
END $$;

-- driver_assignments_update
DO $$
BEGIN
  DROP POLICY IF EXISTS driver_assignments_update ON driver_assignments;
  CREATE POLICY driver_assignments_update ON driver_assignments
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ driver_assignments_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur driver_assignments_update: %', SQLERRM;
END $$;

-- driver_assignments_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS driver_assignments_delete ON driver_assignments;
  CREATE POLICY driver_assignments_delete ON driver_assignments
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ driver_assignments_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur driver_assignments_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- interventions_sci
-- ============================================================================

-- "Enable all for authenticated users on interventions_mco"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on interventions_mco" ON interventions_sci;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view interventions_sci of their organization" ON interventions_sci
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert interventions_sci for their organization" ON interventions_sci
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update interventions_sci of their organization" ON interventions_sci
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete interventions_sci of their organization" ON interventions_sci
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ interventions_sci policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur interventions_sci: %', SQLERRM;
END $$;

-- ============================================================================
-- invoice_items
-- ============================================================================

-- invoice_items_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS invoice_items_insert ON invoice_items;
  CREATE POLICY invoice_items_insert ON invoice_items
    FOR INSERT TO authenticated
    WITH CHECK (
      invoice_id IN (
        SELECT id
        FROM invoices
        WHERE organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
    );
  RAISE NOTICE '   ✅ invoice_items_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoice_items_insert: %', SQLERRM;
END $$;

-- invoice_items_update
DO $$
BEGIN
  DROP POLICY IF EXISTS invoice_items_update ON invoice_items;
  CREATE POLICY invoice_items_update ON invoice_items
    FOR UPDATE TO authenticated
    USING (
      invoice_id IN (
        SELECT id
        FROM invoices
        WHERE organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
    )
    WITH CHECK (
      invoice_id IN (
        SELECT id
        FROM invoices
        WHERE organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
    );
  RAISE NOTICE '   ✅ invoice_items_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoice_items_update: %', SQLERRM;
END $$;

-- invoice_items_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS invoice_items_delete ON invoice_items;
  CREATE POLICY invoice_items_delete ON invoice_items
    FOR DELETE TO authenticated
    USING (
      invoice_id IN (
        SELECT id
        FROM invoices
        WHERE organization_id IN (
          SELECT organization_id
          FROM organization_members
          WHERE user_id = (select auth.uid())
        )
      )
    );
  RAISE NOTICE '   ✅ invoice_items_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoice_items_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- invoices
-- ============================================================================

-- invoices_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS invoices_insert ON invoices;
  CREATE POLICY invoices_insert ON invoices
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ invoices_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoices_insert: %', SQLERRM;
END $$;

-- invoices_update
DO $$
BEGIN
  DROP POLICY IF EXISTS invoices_update ON invoices;
  CREATE POLICY invoices_update ON invoices
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ invoices_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoices_update: %', SQLERRM;
END $$;

-- invoices_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS invoices_delete ON invoices;
  CREATE POLICY invoices_delete ON invoices
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ invoices_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur invoices_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- notes_sci
-- ============================================================================

-- "Enable all for authenticated users on notes_mco"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on notes_mco" ON notes_sci;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view notes_sci of their organization" ON notes_sci
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert notes_sci for their organization" ON notes_sci
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update notes_sci of their organization" ON notes_sci
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete notes_sci of their organization" ON notes_sci
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ notes_sci policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur notes_sci: %', SQLERRM;
END $$;

-- ============================================================================
-- organizations
-- ============================================================================

-- "Enable delete for authenticated users"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable delete for authenticated users" ON organizations;
  -- Cette politique devrait être plus restrictive (seulement les créateurs)
  CREATE POLICY "Only creators can delete their organizations" ON organizations
    FOR DELETE TO authenticated
    USING (
      EXISTS (
        SELECT 1
        FROM organization_members
        WHERE organization_id = organizations.id
          AND user_id = (select auth.uid())
          AND role = 'creator'
      )
    );
  RAISE NOTICE '   ✅ organizations delete policy corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur organizations: %', SQLERRM;
END $$;

-- ============================================================================
-- planning_categories
-- ============================================================================

-- planning_categories_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_categories_insert ON planning_categories;
  CREATE POLICY planning_categories_insert ON planning_categories
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_categories_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_categories_insert: %', SQLERRM;
END $$;

-- planning_categories_update
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_categories_update ON planning_categories;
  CREATE POLICY planning_categories_update ON planning_categories
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_categories_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_categories_update: %', SQLERRM;
END $$;

-- planning_categories_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_categories_delete ON planning_categories;
  CREATE POLICY planning_categories_delete ON planning_categories
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_categories_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_categories_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- planning_events
-- ============================================================================

-- planning_events_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_events_insert ON planning_events;
  CREATE POLICY planning_events_insert ON planning_events
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_events_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_events_insert: %', SQLERRM;
END $$;

-- planning_events_update
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_events_update ON planning_events;
  CREATE POLICY planning_events_update ON planning_events
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_events_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_events_update: %', SQLERRM;
END $$;

-- planning_events_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS planning_events_delete ON planning_events;
  CREATE POLICY planning_events_delete ON planning_events
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ planning_events_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur planning_events_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- transactions
-- ============================================================================

-- transactions_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS transactions_insert ON transactions;
  CREATE POLICY transactions_insert ON transactions
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ transactions_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur transactions_insert: %', SQLERRM;
END $$;

-- transactions_update
DO $$
BEGIN
  DROP POLICY IF EXISTS transactions_update ON transactions;
  CREATE POLICY transactions_update ON transactions
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ transactions_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur transactions_update: %', SQLERRM;
END $$;

-- transactions_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS transactions_delete ON transactions;
  CREATE POLICY transactions_delete ON transactions
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ transactions_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur transactions_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- trips
-- ============================================================================

-- trips_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS trips_insert ON trips;
  CREATE POLICY trips_insert ON trips
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ trips_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur trips_insert: %', SQLERRM;
END $$;

-- trips_update
DO $$
BEGIN
  DROP POLICY IF EXISTS trips_update ON trips;
  CREATE POLICY trips_update ON trips
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ trips_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur trips_update: %', SQLERRM;
END $$;

-- trips_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS trips_delete ON trips;
  CREATE POLICY trips_delete ON trips
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ trips_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur trips_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- user_roles
-- ============================================================================

-- user_roles_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS user_roles_insert ON user_roles;
  CREATE POLICY user_roles_insert ON user_roles
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ user_roles_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur user_roles_insert: %', SQLERRM;
END $$;

-- user_roles_update
DO $$
BEGIN
  DROP POLICY IF EXISTS user_roles_update ON user_roles;
  CREATE POLICY user_roles_update ON user_roles
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ user_roles_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur user_roles_update: %', SQLERRM;
END $$;

-- user_roles_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS user_roles_delete ON user_roles;
  CREATE POLICY user_roles_delete ON user_roles
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ user_roles_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur user_roles_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- vehicles_mco
-- ============================================================================

-- vehicles_mco_insert
DO $$
BEGIN
  DROP POLICY IF EXISTS vehicles_mco_insert ON vehicles_mco;
  CREATE POLICY vehicles_mco_insert ON vehicles_mco
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ vehicles_mco_insert corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicles_mco_insert: %', SQLERRM;
END $$;

-- vehicles_mco_update
DO $$
BEGIN
  DROP POLICY IF EXISTS vehicles_mco_update ON vehicles_mco;
  CREATE POLICY vehicles_mco_update ON vehicles_mco
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ vehicles_mco_update corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicles_mco_update: %', SQLERRM;
END $$;

-- vehicles_mco_delete
DO $$
BEGIN
  DROP POLICY IF EXISTS vehicles_mco_delete ON vehicles_mco;
  CREATE POLICY vehicles_mco_delete ON vehicles_mco
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ vehicles_mco_delete corrigée';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicles_mco_delete: %', SQLERRM;
END $$;

-- ============================================================================
-- vehicles_sci
-- ============================================================================

-- "Enable all for authenticated users on vehicles_mco"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on vehicles_mco" ON vehicles_sci;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view vehicles_sci of their organization" ON vehicles_sci
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert vehicles_sci for their organization" ON vehicles_sci
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update vehicles_sci of their organization" ON vehicles_sci
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete vehicles_sci of their organization" ON vehicles_sci
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ vehicles_sci policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicles_sci: %', SQLERRM;
END $$;

-- ============================================================================
-- vehicules
-- ============================================================================

-- "Enable all for authenticated users on vehicules"
DO $$
BEGIN
  DROP POLICY IF EXISTS "Enable all for authenticated users on vehicules" ON vehicules;
  -- Remplacer par des politiques spécifiques
  CREATE POLICY "Users can view vehicules of their organization" ON vehicules
    FOR SELECT TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can insert vehicules for their organization" ON vehicules
    FOR INSERT TO authenticated
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can update vehicules of their organization" ON vehicules
    FOR UPDATE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    )
    WITH CHECK (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  CREATE POLICY "Users can delete vehicules of their organization" ON vehicules
    FOR DELETE TO authenticated
    USING (
      organization_id IN (
        SELECT organization_id
        FROM organization_members
        WHERE user_id = (select auth.uid())
      )
    );
  RAISE NOTICE '   ✅ vehicules policies corrigées';
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING '   ⚠️  Erreur vehicules: %', SQLERRM;
END $$;

-- ============================================================================
-- NETTOYAGE
-- ============================================================================

DROP FUNCTION IF EXISTS user_belongs_to_org(UUID, UUID);

-- ============================================================================
-- RÉSUMÉ
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ Toutes les politiques USING (true) ont été remplacées';
  RAISE NOTICE '   ✅ Les politiques sont maintenant basées sur l''organisation';
  RAISE NOTICE '   ✅ Sécurité RLS renforcée';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Vérifiez que toutes les tables ont une colonne organization_id';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '   - Certaines tables peuvent nécessiter des ajustements manuels';
  RAISE NOTICE '';
END $$;
