-- ============================================
-- SCRIPT SQL POUR RÉACTIVER RLS AVEC POLITIQUES SIMPLES
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Réactiver RLS
-- ============================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTIE 2: Supprimer toutes les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;

DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.interventions;
DROP POLICY IF EXISTS "interventions_delete" ON public.interventions;
DROP POLICY IF EXISTS "interventions_insert" ON public.interventions;
DROP POLICY IF EXISTS "interventions_select" ON public.interventions;
DROP POLICY IF EXISTS "interventions_update" ON public.interventions;

-- ============================================
-- PARTIE 3: Créer des politiques très simples
-- ============================================

-- Politique pour clients : permet tout si l'utilisateur est authentifié
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (true)  -- Permet tout temporairement pour tester
  WITH CHECK (true);

-- Politique pour interventions : permet tout si l'utilisateur est authentifié
CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (true)  -- Permet tout temporairement pour tester
  WITH CHECK (true);

-- ============================================
-- PARTIE 4: Vérification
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
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('clients', 'interventions')
ORDER BY tablename, policyname;

-- ============================================
-- PARTIE 5: Rafraîchir le cache
-- ============================================

NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- ⚠️ ATTENTION : Ces politiques permettent TOUT (USING (true))
-- C'est pour tester si le problème vient de la logique des politiques
-- 
-- Si ça fonctionne avec USING (true), alors le problème vient de :
-- - auth.uid() qui retourne NULL même pour les utilisateurs authentifiés
-- - La session d'authentification qui n'est pas correctement passée
-- 
-- Après le test :
-- 1. Si ça fonctionne, nous créerons des politiques plus sécurisées
-- 2. Si ça ne fonctionne pas, le problème vient d'autre chose
-- 
-- Pour plus de sécurité plus tard, remplacez USING (true) par :
-- USING (auth.uid() IS NOT NULL)
-- ============================================
