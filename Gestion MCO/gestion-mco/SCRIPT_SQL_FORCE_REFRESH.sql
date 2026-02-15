-- ============================================
-- SCRIPT SQL POUR FORCER LE RAFRAÎCHISSEMENT COMPLET
-- Généré le 24/01/2026
-- Ce script force Supabase à recharger complètement le schéma
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier que les colonnes existent
-- ============================================

SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('interventions', 'clients')
  AND column_name IN ('date', 'status', 'organization_id', 'type', 'vehicule_id')
ORDER BY table_name, column_name;

-- ============================================
-- PARTIE 2: Vérifier que les politiques RLS sont correctes
-- ============================================

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 3: S'assurer que RLS est activé
-- ============================================

ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTIE 4: Forcer le rafraîchissement du cache Supabase
-- ============================================

-- Méthode 1: NOTIFY pgrst
NOTIFY pgrst, 'reload schema';

-- Méthode 2: Invalider le cache PostgreSQL (si disponible)
-- SELECT pg_notify('pgrst', 'reload schema');

-- ============================================
-- PARTIE 5: Vérifier que vehicule_id est nullable
-- ============================================

-- S'assurer que vehicule_id est nullable pour éviter les erreurs 400
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'vehicule_id'
    AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.interventions 
    ALTER COLUMN vehicule_id DROP NOT NULL;
    
    RAISE NOTICE 'Colonne vehicule_id rendue nullable';
  ELSE
    RAISE NOTICE 'Colonne vehicule_id est déjà nullable';
  END IF;
END $$;

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après l'exécution :
-- 1. Attendez 30-60 secondes (plus long que d'habitude)
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete)
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 4. Si les erreurs persistent, vérifiez dans Supabase Dashboard :
--    - Table Editor > clients : Vérifiez que vous pouvez voir les données
--    - Table Editor > interventions : Vérifiez que vous pouvez voir les données
--    - Authentication > Users : Vérifiez que votre session est active
-- ============================================
