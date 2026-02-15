-- ============================================================================
-- RLS Disabled in Public - Activer RLS sur les tables exposées
-- Référence: https://supabase.com/docs/guides/database/database-linter?lint=0013_rls_disabled_in_public
-- ============================================================================

-- CLIENTS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view clients in their organizations" ON public.clients;
CREATE POLICY "Users can view clients in their organizations" ON public.clients FOR SELECT
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can insert clients in their organizations" ON public.clients;
CREATE POLICY "Members can insert clients in their organizations" ON public.clients FOR INSERT
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can update clients in their organizations" ON public.clients;
CREATE POLICY "Members can update clients in their organizations" ON public.clients FOR UPDATE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins can delete clients in their organizations" ON public.clients;
CREATE POLICY "Admins can delete clients in their organizations" ON public.clients FOR DELETE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()) AND role IN ('admin', 'creator')));

-- CLIENT_VEHICLES (accès via client → organization)
ALTER TABLE public.client_vehicles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view client_vehicles of their org clients" ON public.client_vehicles;
CREATE POLICY "Users can view client_vehicles of their org clients" ON public.client_vehicles FOR SELECT
  USING (client_id IS NULL OR client_id IN (SELECT id FROM clients WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()))));

DROP POLICY IF EXISTS "Members can insert client_vehicles" ON public.client_vehicles;
CREATE POLICY "Members can insert client_vehicles" ON public.client_vehicles FOR INSERT
  WITH CHECK (client_id IS NULL OR client_id IN (SELECT id FROM clients WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()))));

DROP POLICY IF EXISTS "Members can update client_vehicles" ON public.client_vehicles;
CREATE POLICY "Members can update client_vehicles" ON public.client_vehicles FOR UPDATE
  USING (client_id IS NULL OR client_id IN (SELECT id FROM clients WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()))))
  WITH CHECK (client_id IS NULL OR client_id IN (SELECT id FROM clients WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()))));

DROP POLICY IF EXISTS "Admins can delete client_vehicles" ON public.client_vehicles;
CREATE POLICY "Admins can delete client_vehicles" ON public.client_vehicles FOR DELETE
  USING (client_id IS NULL OR client_id IN (SELECT id FROM clients WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()))));

-- INTERVENTIONS
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view interventions in their organizations" ON public.interventions;
CREATE POLICY "Users can view interventions in their organizations" ON public.interventions FOR SELECT
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can insert interventions in their organizations" ON public.interventions;
CREATE POLICY "Members can insert interventions in their organizations" ON public.interventions FOR INSERT
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can update interventions in their organizations" ON public.interventions;
CREATE POLICY "Members can update interventions in their organizations" ON public.interventions FOR UPDATE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can delete interventions in their organizations" ON public.interventions;
CREATE POLICY "Members can delete interventions in their organizations" ON public.interventions FOR DELETE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

-- DRIVERS_ARCHIVE
ALTER TABLE public.drivers_archive ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view drivers_archive in their organizations" ON public.drivers_archive;
CREATE POLICY "Users can view drivers_archive in their organizations" ON public.drivers_archive FOR SELECT
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can insert drivers_archive" ON public.drivers_archive;
CREATE POLICY "Members can insert drivers_archive" ON public.drivers_archive FOR INSERT
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Members can update drivers_archive" ON public.drivers_archive;
CREATE POLICY "Members can update drivers_archive" ON public.drivers_archive FOR UPDATE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

DROP POLICY IF EXISTS "Admins can delete drivers_archive" ON public.drivers_archive;
CREATE POLICY "Admins can delete drivers_archive" ON public.drivers_archive FOR DELETE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()) AND role IN ('admin', 'creator')));
