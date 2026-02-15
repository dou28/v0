-- ============================================================================
-- CORRECTIONS LINTER SUPABASE - Sécurité
-- Référence: https://supabase.com/docs/guides/database/database-linter
-- ============================================================================
-- 1. function_search_path_mutable : Fixer search_path sur les fonctions
-- 2. rls_policy_always_true : Supprimer la politique permissive sur user_google_drive_tokens
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. FONCTIONS - Fixer search_path (évite les attaques par manipulation de search_path)
-- ----------------------------------------------------------------------------

ALTER FUNCTION public.normalize_intervention_type() SET search_path = public;
ALTER FUNCTION public.sync_status_to_statut() SET search_path = public;
ALTER FUNCTION public.ensure_type_not_null() SET search_path = public;
ALTER FUNCTION public.sync_description_to_descriptif() SET search_path = public;
ALTER FUNCTION public.create_debug_connection_table() SET search_path = public;
ALTER FUNCTION public.cleanup_test_mobile_notes() SET search_path = public;
ALTER FUNCTION public.restore_driver_from_archive(UUID) SET search_path = public;
ALTER FUNCTION public.archive_driver_before_delete() SET search_path = public;
ALTER FUNCTION public.sync_plate_number_from_immatriculation() SET search_path = public;

-- optimize_auth_calls peut ne pas exister (créée manuellement) - exécution conditionnelle
DO $$
BEGIN
  ALTER FUNCTION public.optimize_auth_calls(text) SET search_path = public;
EXCEPTION WHEN undefined_function THEN
  NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 2. RLS - Supprimer la politique permissive sur user_google_drive_tokens
-- ----------------------------------------------------------------------------
-- La politique "Service role full access for edge functions" (USING true, WITH CHECK true)
-- contourne la RLS et crée une faille de sécurité.
-- Les Edge Functions utilisent SUPABASE_SERVICE_ROLE_KEY qui contourne déjà RLS.
-- La politique "Users can manage own google drive tokens" suffit pour l'accès client.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Service role full access for edge functions" ON public.user_google_drive_tokens;
