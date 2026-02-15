-- ============================================
-- SCRIPT SQL POUR CRÉER DES POLITIQUES RLS
-- SANS accéder à auth.users (qui cause "permission denied")
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Supprimer les anciennes politiques
-- ============================================

DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

-- ============================================
-- PARTIE 2: Créer des politiques qui n'utilisent PAS auth.users
-- ============================================

-- Option 1: Utiliser seulement auth.uid() et auth.role()
-- Cette approche ne nécessite pas d'accéder à auth.users

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    -- Vérifier que l'utilisateur est authentifié via auth.uid()
    -- Si auth.uid() retourne NULL, l'utilisateur n'est pas authentifié
    auth.uid() IS NOT NULL
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    auth.uid() IS NOT NULL
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
  );

-- ============================================
-- PARTIE 3: Alternative - Si auth.uid() ne fonctionne toujours pas
-- ============================================

-- Décommentez cette section si l'option 1 ne fonctionne pas
-- Cette option utilise current_setting pour lire le JWT directement

/*
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Access interventions" ON public.interventions;

CREATE POLICY "Access clients" 
  ON public.clients 
  FOR ALL 
  USING (
    -- Vérifier que le JWT contient un sub (subject = user ID)
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
  )
  WITH CHECK (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
  );

CREATE POLICY "Access interventions" 
  ON public.interventions 
  FOR ALL 
  USING (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
  )
  WITH CHECK (
    current_setting('request.jwt.claim.sub', true) IS NOT NULL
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
-- Ce script crée des politiques RLS qui n'utilisent PAS auth.users
-- pour éviter l'erreur "permission denied for table users"
-- 
-- L'option 1 utilise seulement auth.uid() IS NOT NULL
-- L'option 2 (commentée) utilise current_setting pour lire le JWT
-- 
-- Après l'exécution :
-- 1. Attendez 30 secondes
-- 2. Videz le cache du navigateur
-- 3. Rechargez la page
-- 4. Testez l'application
-- 
-- Si l'option 1 ne fonctionne pas, décommentez l'option 2
-- ============================================
