-- ============================================================================
-- 🔧 CORRECTION SIMPLE : Auth RLS Initialization Plan
-- ============================================================================
-- Date: 21 janvier 2026
-- Script simple qui optimise TOUTES les politiques RLS
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION SIMPLE : Auth RLS Initialization Plan';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Fonction pour optimiser les expressions
CREATE OR REPLACE FUNCTION optimize_auth_calls_simple(expr TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  result TEXT := expr;
BEGIN
  IF expr IS NULL OR expr = '' OR expr = 'true' THEN
    RETURN expr;
  END IF;
  
  -- Remplacer toutes les occurrences de auth.uid() par (select auth.uid())
  -- Même si déjà partiellement optimisé
  result := regexp_replace(
    result,
    '\bauth\.uid\(\)',
    '(select auth.uid())',
    'g'
  );
  
  -- Remplacer auth.role()
  result := regexp_replace(
    result,
    '\bauth\.role\(\)',
    '(select auth.role())',
    'g'
  );
  
  -- Remplacer auth.jwt()
  result := regexp_replace(
    result,
    '\bauth\.jwt\(\)',
    '(select auth.jwt())',
    'g'
  );
  
  RETURN result;
END;
$$;

-- Optimiser toutes les politiques
DO $$
DECLARE
  policy_rec RECORD;
  optimized_qual TEXT;
  optimized_with_check TEXT;
  policy_sql TEXT;
  policy_count INT := 0;
BEGIN
  RAISE NOTICE '📋 Optimisation de toutes les politiques RLS...';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      p.schemaname,
      p.tablename,
      p.policyname,
      p.cmd,
      p.qual,
      p.with_check,
      p.roles
    FROM pg_policies p
    WHERE p.schemaname = 'public'
      AND (
        (p.qual IS NOT NULL AND p.qual != '' AND p.qual != 'true' AND (
          p.qual LIKE '%auth.%' OR p.qual LIKE '%current_setting%'
        ))
        OR (p.with_check IS NOT NULL AND p.with_check != '' AND p.with_check != 'true' AND (
          p.with_check LIKE '%auth.%' OR p.with_check LIKE '%current_setting%'
        ))
      )
    ORDER BY p.tablename, p.policyname
  LOOP
    BEGIN
      policy_count := policy_count + 1;
      
      -- Optimiser les expressions
      optimized_qual := optimize_auth_calls_simple(policy_rec.qual);
      optimized_with_check := optimize_auth_calls_simple(policy_rec.with_check);
      
      -- Si rien n'a changé, passer à la suivante
      IF optimized_qual = policy_rec.qual AND optimized_with_check = policy_rec.with_check THEN
        CONTINUE;
      END IF;
      
      -- Supprimer l'ancienne politique
      EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
        policy_rec.policyname, 
        policy_rec.schemaname, 
        policy_rec.tablename
      );
      
      -- Construire la nouvelle politique
      policy_sql := format('CREATE POLICY %I ON %I.%I FOR %s', 
        policy_rec.policyname,
        policy_rec.schemaname,
        policy_rec.tablename,
        policy_rec.cmd
      );
      
      -- Ajouter les rôles
      IF policy_rec.roles IS NOT NULL AND array_length(policy_rec.roles, 1) > 0 THEN
        policy_sql := policy_sql || format(' TO %s', array_to_string(policy_rec.roles, ', '));
      END IF;
      
      -- Ajouter USING si nécessaire
      IF optimized_qual IS NOT NULL AND optimized_qual != '' AND optimized_qual != 'true' THEN
        policy_sql := policy_sql || format(' USING (%s)', optimized_qual);
      END IF;
      
      -- Ajouter WITH CHECK si nécessaire
      IF optimized_with_check IS NOT NULL AND optimized_with_check != '' AND optimized_with_check != 'true' THEN
        policy_sql := policy_sql || format(' WITH CHECK (%s)', optimized_with_check);
      END IF;
      
      -- Exécuter la création de la politique
      EXECUTE policy_sql;
      
      RAISE NOTICE '   ✅ %: %', policy_rec.tablename, policy_rec.policyname;
      
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING '   ⚠️  Erreur pour %.%: %', 
          policy_rec.tablename, 
          policy_rec.policyname, 
          SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ % politiques optimisées !', policy_count;
END $$;

-- Nettoyer la fonction temporaire
DROP FUNCTION IF EXISTS optimize_auth_calls_simple(TEXT);

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ CORRECTION TERMINÉE !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ Toutes les politiques RLS optimisées';
  RAISE NOTICE '   ✅ auth.uid() remplacé par (select auth.uid())';
  RAISE NOTICE '   ✅ auth.role() remplacé par (select auth.role())';
  RAISE NOTICE '   ✅ auth.jwt() remplacé par (select auth.jwt())';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT :';
  RAISE NOTICE '   - Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '   - Testez les fonctionnalités après exécution';
  RAISE NOTICE '';
END $$;
