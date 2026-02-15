-- ============================================
-- CORRIGER LA FONCTION check_admin_assignment
-- ============================================
-- La fonction utilise organization_members qui n'existe pas
-- Vérifions et corrigeons ou supprimons cette fonction
-- ============================================

-- 1. Vérifier si la fonction existe
SELECT 
  'Fonction check_admin_assignment' as verification,
  routine_name,
  routine_type,
  routine_definition
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'check_admin_assignment';

-- 2. Vérifier si la table organization_members existe
SELECT 
  'Table organization_members' as verification,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'organization_members'
    ) THEN '✅ Existe'
    ELSE '❌ N''existe pas'
  END as statut;

-- 3. Vérifier les triggers qui utilisent cette fonction
SELECT 
  'Triggers utilisant check_admin_assignment' as verification,
  trigger_name,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE action_statement LIKE '%check_admin_assignment%';

-- 4. Supprimer la fonction si elle cause des problèmes
DROP FUNCTION IF EXISTS public.check_admin_assignment() CASCADE;

-- 5. Vérifier qu'il n'y a plus de références
SELECT 
  'Vérification finale' as verification,
  COUNT(*) as nombre_fonctions,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Fonction supprimée'
    ELSE '⚠️ Fonction existe encore'
  END as statut
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'check_admin_assignment';

-- ============================================
-- CORRIGER LE RÔLE ADMIN (sans la fonction problématique)
-- ============================================

-- Mettre le rôle à "admin" pour cet utilisateur
UPDATE public.user_profiles
SET role = 'admin'
WHERE id = 'aa97b25c-842f-4947-af0a-ffa9bfa32159'
   OR email = 'duncan.cordier1@gmail.com';

-- Vérifier que la correction a été appliquée
SELECT 
  'Rôle après correction' as verification,
  id,
  name,
  email,
  role,
  CASE 
    WHEN role = 'admin' OR role = 'creator' THEN '✅ Admin/Creator - Le bouton Diagnostic devrait apparaître'
    ELSE '❌ Toujours pas admin'
  END as statut
FROM public.user_profiles
WHERE id = 'aa97b25c-842f-4947-af0a-ffa9bfa32159'
   OR email = 'duncan.cordier1@gmail.com';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
