-- ============================================================================
-- FIX: Auth RLS Initialization Plan (Performance)
-- Remplace auth.uid() par (select auth.uid()) pour éviter réévaluation par ligne
-- Référence: https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
-- ============================================================================

-- VEHICLES
DROP POLICY IF EXISTS "Users can view vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Members can insert vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Members can update vehicles in their organizations" ON vehicles;
DROP POLICY IF EXISTS "Admins can delete vehicles in their organizations" ON vehicles;

CREATE POLICY "Users can view vehicles in their organizations" ON vehicles FOR SELECT
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

CREATE POLICY "Members can insert vehicles in their organizations" ON vehicles FOR INSERT
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

CREATE POLICY "Members can update vehicles in their organizations" ON vehicles FOR UPDATE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())))
  WITH CHECK (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid())));

CREATE POLICY "Admins can delete vehicles in their organizations" ON vehicles FOR DELETE
  USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = (select auth.uid()) AND role IN ('admin', 'creator')));

-- USER_GOOGLE_DRIVE_TOKENS
DROP POLICY IF EXISTS "Users can manage own google drive tokens" ON user_google_drive_tokens;
CREATE POLICY "Users can manage own google drive tokens" ON user_google_drive_tokens
  FOR ALL USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
