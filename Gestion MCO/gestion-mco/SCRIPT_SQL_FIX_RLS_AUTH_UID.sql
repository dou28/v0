-- ============================================
-- SCRIPT SQL POUR CORRIGER LES POLITIQUES RLS
-- Utilise auth.uid() IS NOT NULL au lieu de auth.role()
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

-- Supprimer toutes les politiques existantes pour clients
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;

-- Supprimer toutes les politiques existantes pour interventions
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.interventions;
DROP POLICY IF EXISTS "interventions_delete" ON public.interventions;
DROP POLICY IF EXISTS "interventions_insert" ON public.interventions;
DROP POLICY IF EXISTS "interventions_select" ON public.interventions;
DROP POLICY IF EXISTS "interventions_update" ON public.interventions;

-- ============================================
-- PARTIE 2: S'assurer que RLS est activé
-- ============================================

ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTIE 3: Créer les nouvelles politiques avec auth.uid()
-- ============================================

-- Politique pour clients (utilise auth.uid() IS NOT NULL - plus fiable)
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Politique pour interventions (utilise auth.uid() IS NOT NULL - plus fiable)
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- PARTIE 4: Vérification
-- ============================================

-- Vérifier les politiques créées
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
-- PARTIE 5: Forcer le rafraîchissement du cache
-- ============================================

-- IMPORTANT: Cette commande force Supabase à recharger le schéma dans son cache
NOTIFY pgrst, 'reload schema';

-- Attendre un peu avant de continuer (optionnel, pour PostgreSQL)
-- SELECT pg_sleep(1);

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après l'exécution :
-- 1. Attendez 30-60 secondes pour que le cache Supabase se rafraîchisse
-- 2. Videz le cache du navigateur (Ctrl+Shift+Delete) - IMPORTANT !
-- 3. Rechargez complètement la page (Ctrl+Shift+R)
-- 4. Vérifiez que vous êtes bien connecté (votre session est active)
-- 5. Relancez le diagnostic
-- 
-- NOTE IMPORTANTE :
-- Ce script utilise auth.uid() IS NOT NULL au lieu de auth.role() = 'authenticated'
-- car auth.uid() est plus fiable et fonctionne mieux avec Supabase Auth
-- ============================================
