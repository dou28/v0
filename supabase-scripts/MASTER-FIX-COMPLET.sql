-- =========================================
-- 🚀 MASTER FIX COMPLET
-- Configure TOUTE l'application en une fois
-- Date : 11 Janvier 2026
-- =========================================

-- Extension pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN RAISE NOTICE '✅ Extension pgcrypto activée'; END $$;

-- ═══════════════════════════════════════
--  PARTIE 1 : ORGANIZATIONS
-- ═══════════════════════════════════════

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "organizations_select" ON organizations;
CREATE POLICY "organizations_select" ON organizations FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "organizations_insert" ON organizations;
CREATE POLICY "organizations_insert" ON organizations FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);
DROP POLICY IF EXISTS "organizations_update" ON organizations;
CREATE POLICY "organizations_update" ON organizations FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);
DROP POLICY IF EXISTS "organizations_delete" ON organizations;
CREATE POLICY "organizations_delete" ON organizations FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ═══════════════════════════════════════
--  PARTIE 2 : ORGANIZATION_MEMBERS
-- ═══════════════════════════════════════

ALTER TABLE organization_members DISABLE ROW LEVEL SECURITY;

DO $$
DECLARE policy_record RECORD;
BEGIN
  FOR policy_record IN SELECT policyname FROM pg_policies WHERE tablename = 'organization_members'
  LOOP
    EXECUTE 'DROP POLICY IF EXISTS "' || policy_record.policyname || '" ON organization_members';
  END LOOP;
END $$;

CREATE POLICY "org_members_select" ON organization_members FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
  OR user_id = auth.uid()
);

CREATE POLICY "org_members_insert" ON organization_members FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

CREATE POLICY "org_members_update" ON organization_members FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator')))
WITH CHECK (EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator')));

CREATE POLICY "org_members_delete" ON organization_members FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;

-- ═══════════════════════════════════════
--  PARTIE 3 : USER_PROFILES
-- ═══════════════════════════════════════

DROP POLICY IF EXISTS "user_profiles_delete" ON user_profiles;
CREATE POLICY "user_profiles_delete" ON user_profiles FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles AS up WHERE up.id = auth.uid() AND up.role IN ('admin', 'creator'))
);

ALTER TABLE organization_members DROP CONSTRAINT IF EXISTS organization_members_user_id_fkey;
ALTER TABLE organization_members ADD CONSTRAINT organization_members_user_id_fkey
FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE;

-- ═══════════════════════════════════════
--  PARTIE 4 : VEHICLES
-- ═══════════════════════════════════════

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "vehicles_select" ON vehicles;
CREATE POLICY "vehicles_select" ON vehicles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "vehicles_insert" ON vehicles;
CREATE POLICY "vehicles_insert" ON vehicles FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);
DROP POLICY IF EXISTS "vehicles_update" ON vehicles;
CREATE POLICY "vehicles_update" ON vehicles FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);
DROP POLICY IF EXISTS "vehicles_delete" ON vehicles;
CREATE POLICY "vehicles_delete" ON vehicles FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ═══════════════════════════════════════
--  PARTIE 5 : DRIVERS
-- ═══════════════════════════════════════

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "drivers_select" ON drivers;
CREATE POLICY "drivers_select" ON drivers FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "drivers_insert" ON drivers;
CREATE POLICY "drivers_insert" ON drivers FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);
DROP POLICY IF EXISTS "drivers_update" ON drivers;
CREATE POLICY "drivers_update" ON drivers FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator', 'manager'))
);
DROP POLICY IF EXISTS "drivers_delete" ON drivers;
CREATE POLICY "drivers_delete" ON drivers FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM user_profiles WHERE user_profiles.id = auth.uid() AND user_profiles.role IN ('admin', 'creator'))
);

-- ═══════════════════════════════════════
--  PARTIE 6 : AUTRES TABLES (voir ligne complète ci-dessus)
-- ═══════════════════════════════════════

-- Clients
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "clients_select" ON clients;
CREATE POLICY "clients_select" ON clients FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "clients_insert" ON clients;
CREATE POLICY "clients_insert" ON clients FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "clients_update" ON clients;
CREATE POLICY "clients_update" ON clients FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "clients_delete" ON clients;
CREATE POLICY "clients_delete" ON clients FOR DELETE TO authenticated USING (true);

-- Interventions
ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "interventions_select" ON interventions;
CREATE POLICY "interventions_select" ON interventions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "interventions_insert" ON interventions;
CREATE POLICY "interventions_insert" ON interventions FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "interventions_update" ON interventions;
CREATE POLICY "interventions_update" ON interventions FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "interventions_delete" ON interventions;
CREATE POLICY "interventions_delete" ON interventions FOR DELETE TO authenticated USING (true);

-- Invoices
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "invoices_select" ON invoices;
CREATE POLICY "invoices_select" ON invoices FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "invoices_insert" ON invoices;
CREATE POLICY "invoices_insert" ON invoices FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "invoices_update" ON invoices;
CREATE POLICY "invoices_update" ON invoices FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "invoices_delete" ON invoices;
CREATE POLICY "invoices_delete" ON invoices FOR DELETE TO authenticated USING (true);

-- Invoice Items
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "invoice_items_select" ON invoice_items;
CREATE POLICY "invoice_items_select" ON invoice_items FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "invoice_items_insert" ON invoice_items;
CREATE POLICY "invoice_items_insert" ON invoice_items FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "invoice_items_update" ON invoice_items;
CREATE POLICY "invoice_items_update" ON invoice_items FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "invoice_items_delete" ON invoice_items;
CREATE POLICY "invoice_items_delete" ON invoice_items FOR DELETE TO authenticated USING (true);

-- Trips
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "trips_select" ON trips;
CREATE POLICY "trips_select" ON trips FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "trips_insert" ON trips;
CREATE POLICY "trips_insert" ON trips FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "trips_update" ON trips;
CREATE POLICY "trips_update" ON trips FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "trips_delete" ON trips;
CREATE POLICY "trips_delete" ON trips FOR DELETE TO authenticated USING (true);

-- Documents
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "documents_select" ON documents;
CREATE POLICY "documents_select" ON documents FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "documents_insert" ON documents;
CREATE POLICY "documents_insert" ON documents FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "documents_update" ON documents;
CREATE POLICY "documents_update" ON documents FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "documents_delete" ON documents;
CREATE POLICY "documents_delete" ON documents FOR DELETE TO authenticated USING (true);

-- Transactions
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transactions_select" ON transactions;
CREATE POLICY "transactions_select" ON transactions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "transactions_insert" ON transactions;
CREATE POLICY "transactions_insert" ON transactions FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "transactions_update" ON transactions;
CREATE POLICY "transactions_update" ON transactions FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "transactions_delete" ON transactions;
CREATE POLICY "transactions_delete" ON transactions FOR DELETE TO authenticated USING (true);

-- Driver Assignments
ALTER TABLE driver_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "driver_assignments_select" ON driver_assignments;
CREATE POLICY "driver_assignments_select" ON driver_assignments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "driver_assignments_insert" ON driver_assignments;
CREATE POLICY "driver_assignments_insert" ON driver_assignments FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "driver_assignments_update" ON driver_assignments;
CREATE POLICY "driver_assignments_update" ON driver_assignments FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "driver_assignments_delete" ON driver_assignments;
CREATE POLICY "driver_assignments_delete" ON driver_assignments FOR DELETE TO authenticated USING (true);

-- Client Vehicles
ALTER TABLE client_vehicles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "client_vehicles_select" ON client_vehicles;
CREATE POLICY "client_vehicles_select" ON client_vehicles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "client_vehicles_insert" ON client_vehicles;
CREATE POLICY "client_vehicles_insert" ON client_vehicles FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "client_vehicles_update" ON client_vehicles;
CREATE POLICY "client_vehicles_update" ON client_vehicles FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "client_vehicles_delete" ON client_vehicles;
CREATE POLICY "client_vehicles_delete" ON client_vehicles FOR DELETE TO authenticated USING (true);

-- Activity Log, Notes, etc.
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "activity_log_select" ON activity_log;
CREATE POLICY "activity_log_select" ON activity_log FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "activity_log_insert" ON activity_log;
CREATE POLICY "activity_log_insert" ON activity_log FOR INSERT TO authenticated WITH CHECK (true);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notes_select" ON notes;
CREATE POLICY "notes_select" ON notes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "notes_insert" ON notes;
CREATE POLICY "notes_insert" ON notes FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notes_update" ON notes;
CREATE POLICY "notes_update" ON notes FOR UPDATE TO authenticated USING (true);
DROP POLICY IF EXISTS "notes_delete" ON notes;
CREATE POLICY "notes_delete" ON notes FOR DELETE TO authenticated USING (true);

-- User Settings
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_settings_select" ON user_settings;
CREATE POLICY "user_settings_select" ON user_settings FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "user_settings_insert" ON user_settings;
CREATE POLICY "user_settings_insert" ON user_settings FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "user_settings_update" ON user_settings;
CREATE POLICY "user_settings_update" ON user_settings FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- ═══════════════════════════════════════
--  PARTIE 7 : FONCTIONS ADMIN
-- ═══════════════════════════════════════

-- Fonction suppression complète
DROP FUNCTION IF EXISTS delete_user_completely(UUID);
CREATE OR REPLACE FUNCTION delete_user_completely(target_user_id UUID)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'creator')) THEN
    RETURN json_build_object('success', false, 'error', 'Admin uniquement');
  END IF;
  DELETE FROM user_profiles WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;
  RETURN json_build_object('success', true, 'message', 'Utilisateur supprimé');
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END; $$;

-- Fonction création avec email confirmé
DROP FUNCTION IF EXISTS admin_create_user(TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION admin_create_user(user_email TEXT, user_password TEXT, user_name TEXT, user_role TEXT DEFAULT 'user')
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_user_id UUID; encrypted_password TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE id = auth.uid() AND role IN ('admin', 'creator')) THEN
    RETURN json_build_object('success', false, 'error', 'Admin uniquement');
  END IF;
  new_user_id := gen_random_uuid();
  encrypted_password := crypt(user_password, gen_salt('bf'));
  INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, role, aud, confirmation_token)
  VALUES (new_user_id, '00000000-0000-0000-0000-000000000000', user_email, encrypted_password, NOW(), NOW(), NOW(), '{"provider":"email","providers":["email"]}'::jsonb, json_build_object('name', user_name, 'role', user_role)::jsonb, false, 'authenticated', 'authenticated', '');
  INSERT INTO user_profiles (id, email, name, role, created_at) VALUES (new_user_id, user_email, user_name, user_role, NOW());
  INSERT INTO auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), new_user_id, json_build_object('sub', new_user_id::text, 'email', user_email)::jsonb, 'email', NOW(), NOW(), NOW());
  RETURN json_build_object('success', true, 'user_id', new_user_id, 'message', 'Créé avec email confirmé');
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END; $$;

-- ═══════════════════════════════════════
--  VÉRIFICATION FINALE
-- ═══════════════════════════════════════

DO $$
DECLARE org_count INTEGER; vehicle_count INTEGER; driver_count INTEGER; user_count INTEGER; policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO org_count FROM organizations;
  SELECT COUNT(*) INTO vehicle_count FROM vehicles;
  SELECT COUNT(*) INTO driver_count FROM drivers;
  SELECT COUNT(*) INTO user_count FROM user_profiles;
  SELECT COUNT(*) INTO policy_count FROM pg_policies WHERE schemaname = 'public';
  
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '✅ CONFIGURATION MASTER TERMINÉE !';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '🏢 Organizations : %', org_count;
  RAISE NOTICE '🚗 Véhicules : %', vehicle_count;
  RAISE NOTICE '👤 Chauffeurs : %', driver_count;
  RAISE NOTICE '👥 Utilisateurs : %', user_count;
  RAISE NOTICE '🔒 Policies RLS : %', policy_count;
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

SELECT '✅ TOUTE L''APPLICATION EST CONFIGURÉE !' as status;
