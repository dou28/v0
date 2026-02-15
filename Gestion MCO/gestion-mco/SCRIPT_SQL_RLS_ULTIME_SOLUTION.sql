-- ============================================
-- SCRIPT SQL ULTIME SOLUTION POUR RLS
-- Si auth.uid() ne fonctionne pas, utiliser current_setting
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Créer des politiques qui utilisent current_setting
-- ============================================
-- Cette approche lit directement le JWT sans utiliser auth.uid()
-- Plus fiable si auth.uid() ne fonctionne pas correctement

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    -- Vérifier que le JWT contient un sub (subject = user ID)
    -- current_setting lit directement depuis le JWT
    COALESCE(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claim.user_id', true),
      ''
    ) != ''
    -- Fallback: si current_setting ne fonctionne pas, utiliser auth.uid()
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

-- ============================================
-- PARTIE 3: Alternative - Si current_setting ne fonctionne pas non plus
-- ============================================

-- Décommentez cette section si les politiques ci-dessus ne fonctionnent pas
-- Cette option permet tout temporairement pour identifier si le problème vient vraiment de RLS

/*
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ATTENTION: Ces politiques permettent TOUT (pour test uniquement)
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (true)
  WITH CHECK (true);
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
-- Ce script crée des politiques RLS qui utilisent current_setting
-- pour lire le JWT directement, plus fiable que auth.uid() dans certains cas
-- 
-- Si ça ne fonctionne toujours pas, décommentez la section "Alternative"
-- qui permet tout temporairement pour tester si le problème vient vraiment de RLS
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- 
-- Si les erreurs persistent même avec USING (true), alors le problème
-- ne vient PAS des politiques RLS mais d'autre chose (colonnes, format, etc.)
-- ============================================
