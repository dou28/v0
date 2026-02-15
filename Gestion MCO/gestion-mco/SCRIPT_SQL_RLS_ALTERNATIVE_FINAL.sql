-- ============================================
-- SCRIPT SQL POUR CRÉER DES POLITIQUES RLS ALTERNATIVES
-- Si auth.uid() ne fonctionne pas
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Option A - Vérifier via auth.users
-- ============================================

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE users.id = auth.uid()
    )
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users 
      WHERE users.id = auth.uid()
    )
  );

-- ============================================
-- PARTIE 3: Alternative - Si l'option A ne fonctionne pas
-- ============================================

-- Décommentez cette section si l'option A ne fonctionne pas
-- Cette option permet tout aux utilisateurs authentifiés via JWT

/*
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- Vérifier que le JWT est présent et valide
CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
    OR current_setting('request.jwt.claim.role', true) = 'authenticated'
  )
  WITH CHECK (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
    OR current_setting('request.jwt.claim.role', true) = 'authenticated'
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
    OR current_setting('request.jwt.claim.role', true) = 'authenticated'
  )
  WITH CHECK (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
    OR current_setting('request.jwt.claim.role', true) = 'authenticated'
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
-- Ce script utilise EXISTS avec auth.users pour vérifier l'authentification
-- Si ça ne fonctionne pas, décommentez la section alternative qui utilise
-- current_setting pour vérifier le JWT directement
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- ============================================
