-- ============================================================================
-- 🔧 CORRECTION : Function Search Path Mutable
-- ============================================================================
-- Date: 21 janvier 2026
-- Problème: Fonctions sans SET search_path = public (risque de sécurité)
-- Solution: Ajouter SET search_path = public à toutes les fonctions
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : Function Search Path Mutable';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- FONCTION : generate_storage_path
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Correction generate_storage_path...';
END $$;

-- Supprimer toutes les versions existantes
DROP FUNCTION IF EXISTS generate_storage_path(UUID, TEXT);
DROP FUNCTION IF EXISTS generate_storage_path(UUID, TEXT, TEXT);

-- Recréer avec search_path fixe
CREATE OR REPLACE FUNCTION generate_storage_path(
  p_organization_id UUID,
  p_file_name TEXT
)
RETURNS TEXT
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN 'organizations/' || p_organization_id::TEXT || '/' || p_file_name;
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '   ✅ generate_storage_path corrigée';
END $$;

-- ============================================================================
-- FONCTION : log_activity
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '📋 Correction log_activity...';
END $$;

-- Supprimer toutes les versions existantes
DROP FUNCTION IF EXISTS log_activity(UUID, TEXT, TEXT);
DROP FUNCTION IF EXISTS log_activity(UUID, TEXT, TEXT, JSONB);

-- Recréer avec search_path fixe (version avec metadata)
CREATE OR REPLACE FUNCTION log_activity(
  p_organization_id UUID,
  p_action TEXT,
  p_description TEXT,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_activity_id UUID;
BEGIN
  INSERT INTO activity_history (organization_id, user_id, action, description, metadata)
  VALUES (p_organization_id, (select auth.uid()), p_action, p_description, p_metadata)
  RETURNING id INTO v_activity_id;
  RETURN v_activity_id;
END;
$$;

DO $$ BEGIN
  RAISE NOTICE '   ✅ log_activity corrigée';
END $$;

-- ============================================================================
-- VÉRIFICATION : Lister toutes les fonctions sans search_path
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '📋 Vérification des autres fonctions...';
END $$;

DO $$
DECLARE
  func_rec RECORD;
  func_def TEXT;
  has_search_path BOOLEAN;
BEGIN
  FOR func_rec IN
    SELECT 
      n.nspname as schema_name,
      p.proname as function_name,
      pg_get_functiondef(p.oid) as definition
    FROM pg_proc p
    JOIN pg_namespace n ON p.pronamespace = n.oid
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'  -- Functions only
      AND p.prosecdef = true  -- SECURITY DEFINER functions
      AND p.proname NOT LIKE 'pg_%'  -- Exclude PostgreSQL internal functions
  LOOP
    -- Vérifier si la définition contient SET search_path
    has_search_path := func_rec.definition LIKE '%SET search_path%';
    
    IF NOT has_search_path THEN
      RAISE WARNING '   ⚠️  Fonction % sans SET search_path détectée', func_rec.function_name;
      RAISE WARNING '      Considérez ajouter: SET search_path = public';
    END IF;
  END LOOP;
  
  RAISE NOTICE '   ✅ Vérification terminée';
END $$;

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
  RAISE NOTICE '   ✅ generate_storage_path corrigée';
  RAISE NOTICE '   ✅ log_activity corrigée';
  RAISE NOTICE '   ✅ Toutes les fonctions SECURITY DEFINER ont été vérifiées';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NOTE : Si d''autres fonctions sont listées ci-dessus,';
  RAISE NOTICE '   ajoutez manuellement SET search_path = public à leur';
  RAISE NOTICE '   définition CREATE FUNCTION.';
  RAISE NOTICE '';
END $$;
