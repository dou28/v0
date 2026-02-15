-- =========================================
-- TEST FONCTIONS ADMIN
-- Date : 11 Janvier 2026
-- =========================================

-- 🔍 Vérifier que les fonctions existent
SELECT 
  '🔍 FONCTIONS DISPONIBLES' as info,
  proname as function_name,
  pg_get_function_arguments(oid) as arguments,
  prosecdef as is_security_definer
FROM pg_proc
WHERE proname IN ('admin_create_user', 'delete_user_completely')
ORDER BY proname;

-- 🔍 Lister toutes les fonctions RPC disponibles
SELECT 
  '📋 TOUTES LES FONCTIONS RPC' as info,
  routine_name as function_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_type = 'FUNCTION'
ORDER BY routine_name;

-- Test : Vérifier les permissions auth.users
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'auth' 
    AND table_name = 'users'
  ) THEN
    RAISE NOTICE '✅ Table auth.users accessible';
  ELSE
    RAISE NOTICE '❌ Table auth.users non accessible';
  END IF;
END $$;

-- Vérifier l'extension pgcrypto (nécessaire pour crypt)
SELECT 
  '🔐 Extension pgcrypto' as info,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto')
    THEN '✅ Installée'
    ELSE '❌ Non installée'
  END as status;
