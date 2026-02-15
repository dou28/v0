-- ============================================
-- SCRIPT SQL POUR RÉACTIVER RLS
-- Après avoir testé avec RLS désactivé
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Réactiver RLS
-- ============================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTIE 2: Recréer les politiques RLS
-- ============================================

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- Créer des politiques simples avec auth.uid()
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- PARTIE 3: Vérification
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions');

SELECT 
  tablename,
  policyname,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 4: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Utilisez ce script pour réactiver RLS après les tests
-- ============================================
