-- ============================================
-- SCRIPT SQL POUR TESTER UNE APPROCHE ALTERNATIVE RLS
-- Utilise une politique plus permissive pour tester
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Option 1 - Politiques très permissives (POUR TEST)
-- ============================================

-- ATTENTION : Ces politiques permettent TOUT aux utilisateurs authentifiés
-- Utilisez-les SEULEMENT pour tester si le problème vient des politiques RLS

-- Créer des politiques qui permettent tout si l'utilisateur est authentifié
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    -- Vérifier que l'utilisateur est authentifié de plusieurs façons
    auth.uid() IS NOT NULL 
    OR auth.role() = 'authenticated'
    OR (SELECT COUNT(*) FROM auth.users WHERE id = auth.uid()) > 0
  )
  WITH CHECK (
    auth.uid() IS NOT NULL 
    OR auth.role() = 'authenticated'
    OR (SELECT COUNT(*) FROM auth.users WHERE id = auth.uid()) > 0
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    auth.uid() IS NOT NULL 
    OR auth.role() = 'authenticated'
    OR (SELECT COUNT(*) FROM auth.users WHERE id = auth.uid()) > 0
  )
  WITH CHECK (
    auth.uid() IS NOT NULL 
    OR auth.role() = 'authenticated'
    OR (SELECT COUNT(*) FROM auth.users WHERE id = auth.uid()) > 0
  );

-- ============================================
-- PARTIE 3: Alternative - Désactiver temporairement RLS (POUR TEST UNIQUEMENT)
-- ============================================

-- ATTENTION : Ne faites cela QUE pour tester si le problème vient de RLS
-- RÉACTIVEZ RLS après le test !

-- Décommentez les lignes suivantes pour désactiver RLS temporairement :
/*
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions DISABLE ROW LEVEL SECURITY;

-- Testez votre application maintenant
-- Si ça fonctionne, le problème vient des politiques RLS

-- RÉACTIVEZ RLS après le test :
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interventions ENABLE ROW LEVEL SECURITY;
*/

-- ============================================
-- PARTIE 4: Vérification
-- ============================================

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
-- Ce script crée des politiques RLS plus permissives
-- qui vérifient l'authentification de plusieurs façons
-- 
-- Si les erreurs 406 persistent après cela, le problème
-- pourrait être :
-- 1. La session d'authentification n'est pas valide
-- 2. Les en-têtes HTTP ne sont pas correctement envoyés
-- 3. Un problème avec Supabase lui-même
-- 
-- Dans ce cas, essayez de :
-- 1. Vous déconnecter et vous reconnecter
-- 2. Vérifier dans Supabase Dashboard > Authentication > Users
--    que votre session est active
-- 3. Redémarrer votre projet Supabase
-- ============================================
