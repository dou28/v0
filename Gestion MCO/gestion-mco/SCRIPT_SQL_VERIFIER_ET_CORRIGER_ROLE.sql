-- ============================================
-- VÉRIFIER ET CORRIGER LE RÔLE ADMIN
-- ============================================
-- Le hook useIsAdmin détecte "user" au lieu de "admin"
-- Vérifions et corrigeons le rôle dans user_profiles
-- ============================================

-- 0. Supprimer la fonction problématique qui utilise organization_members
DROP FUNCTION IF EXISTS public.check_admin_assignment() CASCADE;

-- 1. Vérifier le rôle actuel de l'utilisateur
SELECT 
  'Rôle actuel' as verification,
  id,
  name,
  email,
  role,
  CASE 
    WHEN role = 'admin' OR role = 'creator' THEN '✅ Admin/Creator'
    WHEN role = 'user' THEN '❌ User (doit être admin ou creator)'
    ELSE '⚠️ Rôle inconnu'
  END as statut
FROM public.user_profiles
WHERE id = 'aa97b25c-842f-4947-af0a-ffa9bfa32159'
   OR email = 'duncan.cordier1@gmail.com'
   OR name ILIKE '%duncan%';

-- 2. Vérifier tous les utilisateurs et leurs rôles
SELECT 
  'Tous les utilisateurs' as verification,
  id,
  name,
  email,
  role
FROM public.user_profiles
ORDER BY created_at DESC
LIMIT 10;

-- 3. CORRIGER le rôle pour cet utilisateur
-- Mettre le rôle à "admin" ou "creator"
UPDATE public.user_profiles
SET role = 'admin'
WHERE id = 'aa97b25c-842f-4947-af0a-ffa9bfa32159'
   OR email = 'duncan.cordier1@gmail.com';

-- 4. Vérifier que la correction a été appliquée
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
-- Ce script :
-- 1. Vérifie le rôle actuel de l'utilisateur
-- 2. Liste tous les utilisateurs
-- 3. Met le rôle à "admin" pour cet utilisateur
-- 4. Vérifie que la correction a été appliquée
-- 
-- Après l'exécution :
-- 1. Attendez 10-20 secondes
-- 2. Rechargez la page avec Ctrl+Shift+R
-- 3. Le bouton Diagnostic devrait apparaître
-- ============================================
