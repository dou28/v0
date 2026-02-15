-- ============================================
-- SCRIPT SQL POUR CORRIGER LES CONFLITS DE POLITIQUES RLS
-- Généré le 24/01/2026
-- Problème : Des politiques RLS en double causent des conflits
-- Solution : Supprimer les politiques en double et garder seulement FOR ALL
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les politiques en double pour clients
-- ============================================

-- Supprimer les politiques spécifiques qui entrent en conflit avec "Access clients" (FOR ALL)
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;

-- S'assurer que "Access clients" existe et est correcte
DROP POLICY IF EXISTS "Access clients" ON public.clients;

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- PARTIE 2: Supprimer les politiques en double pour interventions
-- ============================================

-- Supprimer les politiques spécifiques qui entrent en conflit avec "Access interventions" (FOR ALL)
DROP POLICY IF EXISTS "interventions_delete" ON public.interventions;
DROP POLICY IF EXISTS "interventions_insert" ON public.interventions;
DROP POLICY IF EXISTS "interventions_select" ON public.interventions;
DROP POLICY IF EXISTS "interventions_update" ON public.interventions;

-- S'assurer que "Access interventions" existe et est correcte
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- PARTIE 3: Vérification
-- ============================================

-- Vérifier les politiques restantes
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
-- PARTIE 4: Rafraîchir le cache Supabase
-- ============================================

-- IMPORTANT: Cette commande force Supabase à recharger le schéma dans son cache
NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Après l'exécution :
-- 1. Attendez 10-30 secondes pour que le cache Supabase se rafraîchisse
-- 2. Rechargez complètement la page (Ctrl+Shift+R ou Cmd+Shift+R)
-- 3. Les erreurs 406 devraient être corrigées
-- ============================================
