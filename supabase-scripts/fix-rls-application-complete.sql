-- =========================================
-- FIX RLS - APPLICATION COMPLÈTE
-- Configure TOUTES les tables de l'application
-- Date : 11 Janvier 2026
-- =========================================

-- ╔═══════════════════════════════════════╗
-- ║   ORGANIZATIONS                      ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "organizations_select" ON organizations;
CREATE POLICY "organizations_select"
ON organizations FOR SELECT TO authenticated
USING (true); -- Tout le monde peut voir toutes les orgs

DROP POLICY IF EXISTS "organizations_insert" ON organizations;
CREATE POLICY "organizations_insert"
ON organizations FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

DROP POLICY IF EXISTS "organizations_update" ON organizations;
CREATE POLICY "organizations_update"
ON organizations FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

DROP POLICY IF EXISTS "organizations_delete" ON organizations;
CREATE POLICY "organizations_delete"
ON organizations FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   VEHICLES (VÉHICULES)               ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vehicles_select" ON vehicles;
CREATE POLICY "vehicles_select"
ON vehicles FOR SELECT TO authenticated
USING (true); -- Tout le monde peut voir tous les véhicules

DROP POLICY IF EXISTS "vehicles_insert" ON vehicles;
CREATE POLICY "vehicles_insert"
ON vehicles FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "vehicles_update" ON vehicles;
CREATE POLICY "vehicles_update"
ON vehicles FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "vehicles_delete" ON vehicles;
CREATE POLICY "vehicles_delete"
ON vehicles FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   DRIVERS (CHAUFFEURS)               ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "drivers_select" ON drivers;
CREATE POLICY "drivers_select"
ON drivers FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "drivers_insert" ON drivers;
CREATE POLICY "drivers_insert"
ON drivers FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "drivers_update" ON drivers;
CREATE POLICY "drivers_update"
ON drivers FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "drivers_delete" ON drivers;
CREATE POLICY "drivers_delete"
ON drivers FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   CLIENTS                            ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "clients_select" ON clients;
CREATE POLICY "clients_select"
ON clients FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "clients_insert" ON clients;
CREATE POLICY "clients_insert"
ON clients FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "clients_update" ON clients;
CREATE POLICY "clients_update"
ON clients FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "clients_delete" ON clients;
CREATE POLICY "clients_delete"
ON clients FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   INTERVENTIONS                      ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interventions_select" ON interventions;
CREATE POLICY "interventions_select"
ON interventions FOR SELECT TO authenticated
USING (true);

DROP POLICY IF EXISTS "interventions_insert" ON interventions;
CREATE POLICY "interventions_insert"
ON interventions FOR INSERT TO authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "interventions_update" ON interventions;
CREATE POLICY "interventions_update"
ON interventions FOR UPDATE TO authenticated
USING (true);

DROP POLICY IF EXISTS "interventions_delete" ON interventions;
CREATE POLICY "interventions_delete"
ON interventions FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   INVOICES & INVOICE_ITEMS           ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

-- Invoices
DROP POLICY IF EXISTS "invoices_select" ON invoices;
CREATE POLICY "invoices_select" ON invoices FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "invoices_insert" ON invoices;
CREATE POLICY "invoices_insert" ON invoices FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "invoices_update" ON invoices;
CREATE POLICY "invoices_update" ON invoices FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "invoices_delete" ON invoices;
CREATE POLICY "invoices_delete" ON invoices FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- Invoice Items
DROP POLICY IF EXISTS "invoice_items_select" ON invoice_items;
CREATE POLICY "invoice_items_select" ON invoice_items FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "invoice_items_insert" ON invoice_items;
CREATE POLICY "invoice_items_insert" ON invoice_items FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "invoice_items_update" ON invoice_items;
CREATE POLICY "invoice_items_update" ON invoice_items FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "invoice_items_delete" ON invoice_items;
CREATE POLICY "invoice_items_delete" ON invoice_items FOR DELETE TO authenticated USING (true);

-- ╔═══════════════════════════════════════╗
-- ║   TRIPS (TRAJETS)                    ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE trips ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "trips_select" ON trips;
CREATE POLICY "trips_select" ON trips FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "trips_insert" ON trips;
CREATE POLICY "trips_insert" ON trips FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "trips_update" ON trips;
CREATE POLICY "trips_update" ON trips FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "trips_delete" ON trips;
CREATE POLICY "trips_delete" ON trips FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   DOCUMENTS                          ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "documents_select" ON documents;
CREATE POLICY "documents_select" ON documents FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "documents_insert" ON documents;
CREATE POLICY "documents_insert" ON documents FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "documents_update" ON documents;
CREATE POLICY "documents_update" ON documents FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "documents_delete" ON documents;
CREATE POLICY "documents_delete" ON documents FOR DELETE TO authenticated USING (true);

-- ╔═══════════════════════════════════════╗
-- ║   TRANSACTIONS                       ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "transactions_select" ON transactions;
CREATE POLICY "transactions_select" ON transactions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "transactions_insert" ON transactions;
CREATE POLICY "transactions_insert" ON transactions FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "transactions_update" ON transactions;
CREATE POLICY "transactions_update" ON transactions FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);

DROP POLICY IF EXISTS "transactions_delete" ON transactions;
CREATE POLICY "transactions_delete" ON transactions FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ╔═══════════════════════════════════════╗
-- ║   DRIVER_ASSIGNMENTS                 ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE driver_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "driver_assignments_select" ON driver_assignments;
CREATE POLICY "driver_assignments_select" ON driver_assignments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "driver_assignments_insert" ON driver_assignments;
CREATE POLICY "driver_assignments_insert" ON driver_assignments FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "driver_assignments_update" ON driver_assignments;
CREATE POLICY "driver_assignments_update" ON driver_assignments FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "driver_assignments_delete" ON driver_assignments;
CREATE POLICY "driver_assignments_delete" ON driver_assignments FOR DELETE TO authenticated USING (true);

-- ╔═══════════════════════════════════════╗
-- ║   CLIENT_VEHICLES                    ║
-- ╚═══════════════════════════════════════╝

ALTER TABLE client_vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "client_vehicles_select" ON client_vehicles;
CREATE POLICY "client_vehicles_select" ON client_vehicles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "client_vehicles_insert" ON client_vehicles;
CREATE POLICY "client_vehicles_insert" ON client_vehicles FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "client_vehicles_update" ON client_vehicles;
CREATE POLICY "client_vehicles_update" ON client_vehicles FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "client_vehicles_delete" ON client_vehicles;
CREATE POLICY "client_vehicles_delete" ON client_vehicles FOR DELETE TO authenticated USING (true);

-- ╔═══════════════════════════════════════╗
-- ║   AUTRES TABLES                      ║
-- ╚═══════════════════════════════════════╝

-- Activity Log
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "activity_log_select" ON activity_log;
CREATE POLICY "activity_log_select" ON activity_log FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
CREATE POLICY "activity_log_insert" ON activity_log FOR INSERT TO authenticated WITH CHECK (true);

-- Activity History
ALTER TABLE activity_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "activity_history_select" ON activity_history;
CREATE POLICY "activity_history_select" ON activity_history FOR SELECT TO authenticated USING (true);

-- Budget Settings
ALTER TABLE budget_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "budget_settings_select" ON budget_settings;
CREATE POLICY "budget_settings_select" ON budget_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "budget_settings_insert" ON budget_settings;
CREATE POLICY "budget_settings_insert" ON budget_settings FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "budget_settings_update" ON budget_settings;
CREATE POLICY "budget_settings_update" ON budget_settings FOR UPDATE TO authenticated USING (true);

-- Expense Categories
ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "expense_categories_select" ON expense_categories;
CREATE POLICY "expense_categories_select" ON expense_categories FOR SELECT TO authenticated USING (true);

-- Notes
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notes_select" ON notes;
CREATE POLICY "notes_select" ON notes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "notes_insert" ON notes;
CREATE POLICY "notes_insert" ON notes FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notes_update" ON notes;
CREATE POLICY "notes_update" ON notes FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "notes_delete" ON notes;
CREATE POLICY "notes_delete" ON notes FOR DELETE TO authenticated USING (true);

-- Security Alerts
ALTER TABLE security_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "security_alerts_select" ON security_alerts;
CREATE POLICY "security_alerts_select" ON security_alerts FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- User Settings
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_settings_select" ON user_settings;
CREATE POLICY "user_settings_select" ON user_settings FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "user_settings_insert" ON user_settings;
CREATE POLICY "user_settings_insert" ON user_settings FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "user_settings_update" ON user_settings;
CREATE POLICY "user_settings_update" ON user_settings FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- ╔═══════════════════════════════════════╗
-- ║   VÉRIFICATION                       ║
-- ╚═══════════════════════════════════════╝

DO $$
DECLARE
  table_count INTEGER;
  policy_count INTEGER;
BEGIN
  SELECT COUNT(DISTINCT tablename) INTO table_count
  FROM pg_policies
  WHERE schemaname = 'public';
  
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public';
  
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ RLS CONFIGURÉ';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '📋 Tables avec policies : %', table_count;
  RAISE NOTICE '🔒 Policies créées : %', policy_count;
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

SELECT '✅ RLS CONFIGURÉ SUR TOUTE L''APPLICATION' as status;
