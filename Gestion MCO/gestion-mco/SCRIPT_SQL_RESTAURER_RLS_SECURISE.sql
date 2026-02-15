-- ============================================
-- SCRIPT SQL POUR RESTAURER DES POLITIQUES RLS SÉCURISÉES
-- Après avoir testé avec RLS permissif
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les politiques permissives
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Créer des politiques sécurisées
-- ============================================

-- Option 1: Utiliser auth.uid() (le plus simple)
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
-- PARTIE 3: Alternative - Si auth.uid() ne fonctionne pas
-- ============================================

-- Décommentez cette section si l'option 1 ne fonctionne pas
/*
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- Utiliser current_setting avec fallback
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    COALESCE(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claim.user_id', true),
      ''
    ) != ''
    OR auth.uid() IS NOT NULL
  )
  WITH CHECK (
    COALESCE(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claim.user_id', true),
      ''
    ) != ''
    OR auth.uid() IS NOT NULL
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    COALESCE(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claim.user_id', true),
      ''
    ) != ''
    OR auth.uid() IS NOT NULL
  )
  WITH CHECK (
    COALESCE(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claim.user_id', true),
      ''
    ) != ''
    OR auth.uid() IS NOT NULL
  );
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
-- Utilisez ce script pour restaurer des politiques RLS sécurisées
-- après avoir testé avec RLS permissif
-- ============================================
