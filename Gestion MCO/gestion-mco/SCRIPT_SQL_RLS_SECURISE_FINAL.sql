-- ============================================
-- SCRIPT SQL POUR CRÉER DES POLITIQUES RLS SÉCURISÉES
-- Qui fonctionnent correctement
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Créer des politiques sécurisées qui fonctionnent
-- ============================================

-- Option 1: Politiques basées sur auth.uid() (recommandé)
-- Si auth.uid() ne fonctionne pas, essayez l'option 2

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    -- Vérifier que l'utilisateur est authentifié
    auth.uid() IS NOT NULL
    -- OU vérifier via auth.role()
    OR auth.role() = 'authenticated'
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
    OR auth.role() = 'authenticated'
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    auth.uid() IS NOT NULL
    OR auth.role() = 'authenticated'
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
    OR auth.role() = 'authenticated'
  );

-- ============================================
-- PARTIE 3: Alternative - Si l'option 1 ne fonctionne pas
-- ============================================

-- Décommentez cette section si les politiques ci-dessus ne fonctionnent pas
-- Cette option vérifie l'authentification via la table auth.users

/*
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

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
-- Ce script crée des politiques RLS sécurisées qui vérifient l'authentification
-- 
-- Si les politiques avec auth.uid() ne fonctionnent pas, décommentez
-- la section "Alternative" qui utilise EXISTS avec auth.users
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- ============================================
