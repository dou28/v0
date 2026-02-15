-- ============================================================================
-- VÉRIFICATION DES POLITIQUES RLS (Row Level Security)
-- ============================================================================
-- Ce script affiche toutes les politiques de sécurité
-- et identifie les problèmes potentiels
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔒 AUDIT DES POLITIQUES RLS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 1. Vérifier si RLS est activé
DO $$
DECLARE
  rls_rec RECORD;
BEGIN
  RAISE NOTICE '1️⃣  ÉTAT DU RLS PAR TABLE :';
  RAISE NOTICE '';
  
  FOR rls_rec IN
    SELECT 
      schemaname,
      tablename,
      rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    AND tablename IN ('organizations', 'organization_members', 'user_profiles')
    ORDER BY tablename
  LOOP
    RAISE NOTICE '   📋 Table: %.%', rls_rec.schemaname, rls_rec.tablename;
    RAISE NOTICE '      RLS activé: %', 
      CASE 
        WHEN rls_rec.rowsecurity THEN '✅ OUI' 
        ELSE '❌ NON' 
      END;
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 2. Lister toutes les politiques
DO $$
DECLARE
  policy_rec RECORD;
  policy_count INTEGER := 0;
BEGIN
  RAISE NOTICE '2️⃣  POLITIQUES RLS DÉFINIES :';
  RAISE NOTICE '';
  
  FOR policy_rec IN
    SELECT 
      schemaname,
      tablename,
      policyname,
      permissive,
      roles,
      cmd,
      qual,
      with_check
    FROM pg_policies
    WHERE schemaname = 'public'
    AND tablename IN ('organizations', 'organization_members', 'user_profiles')
    ORDER BY tablename, policyname
  LOOP
    policy_count := policy_count + 1;
    
    RAISE NOTICE '   📜 Politique #%', policy_count;
    RAISE NOTICE '      Table: %', policy_rec.tablename;
    RAISE NOTICE '      Nom: %', policy_rec.policyname;
    RAISE NOTICE '      Commande: % %',
      policy_rec.cmd,
      CASE 
        WHEN policy_rec.cmd = 'SELECT' THEN '👁️  (Lecture)'
        WHEN policy_rec.cmd = 'INSERT' THEN '➕ (Création)'
        WHEN policy_rec.cmd = 'UPDATE' THEN '✏️  (Modification)'
        WHEN policy_rec.cmd = 'DELETE' THEN '🗑️  (Suppression)'
        ELSE ''
      END;
    RAISE NOTICE '      Type: %', 
      CASE 
        WHEN policy_rec.permissive = 'PERMISSIVE' THEN 'PERMISSIVE (OU logique)'
        ELSE 'RESTRICTIVE (ET logique)'
      END;
    RAISE NOTICE '      Rôles: %', array_to_string(policy_rec.roles, ', ');
    RAISE NOTICE '      Condition (USING): %', 
      COALESCE(policy_rec.qual::TEXT, 'true (aucune restriction)');
    RAISE NOTICE '      Vérification (WITH CHECK): %', 
      COALESCE(policy_rec.with_check::TEXT, 'true (aucune restriction)');
    RAISE NOTICE '';
  END LOOP;
  
  IF policy_count = 0 THEN
    RAISE NOTICE '   ⚠️  AUCUNE politique RLS trouvée !';
    RAISE NOTICE '   ➡️  Si RLS est activé sans politique, RIEN n''est accessible !';
    RAISE NOTICE '';
  END IF;
END $$;

-- 3. Tester l'accès pour chaque utilisateur
DO $$
DECLARE
  user_rec RECORD;
  org_count INTEGER;
BEGIN
  RAISE NOTICE '3️⃣  TEST D''ACCÈS PAR UTILISATEUR :';
  RAISE NOTICE '';
  
  FOR user_rec IN
    SELECT id, email FROM auth.users ORDER BY created_at
  LOOP
    RAISE NOTICE '   👤 Utilisateur: %', user_rec.email;
    
    -- Compter les organisations visibles
    SELECT COUNT(*) INTO org_count
    FROM organizations o
    JOIN organization_members om ON o.id = om.organization_id
    WHERE om.user_id = user_rec.id
    AND o.is_deleted = false;
    
    RAISE NOTICE '      🏢 Organisations visibles: %', org_count;
    
    IF org_count = 0 THEN
      RAISE NOTICE '      ❌ Aucune organisation accessible';
      
      -- Vérifier si des organisations existent mais sont inaccessibles
      DECLARE
        total_orgs INTEGER;
        user_memberships INTEGER;
      BEGIN
        SELECT COUNT(*) INTO total_orgs 
        FROM organizations 
        WHERE is_deleted = false;
        
        SELECT COUNT(*) INTO user_memberships
        FROM organization_members
        WHERE user_id = user_rec.id;
        
        RAISE NOTICE '      📊 Organisations totales (toutes confondues): %', total_orgs;
        RAISE NOTICE '      📊 Adhésions de cet utilisateur: %', user_memberships;
        
        IF user_memberships = 0 THEN
          RAISE NOTICE '      ⚠️  L''utilisateur n''est membre d''AUCUNE organisation';
          RAISE NOTICE '      ➡️  Exécutez /create-test-organization.sql';
        ELSE
          RAISE NOTICE '      ⚠️  L''utilisateur a des adhésions mais ne voit rien';
          RAISE NOTICE '      ➡️  Les politiques RLS bloquent l''accès !';
        END IF;
      END;
    ELSE
      RAISE NOTICE '      ✅ Accès OK';
    END IF;
    
    RAISE NOTICE '';
  END LOOP;
END $$;

-- 4. Recommandations
DO $$
DECLARE
  has_orgs BOOLEAN;
  has_members BOOLEAN;
  has_policies BOOLEAN;
  rls_enabled BOOLEAN;
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '📋 DIAGNOSTIC ET RECOMMANDATIONS';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Vérifications
  SELECT EXISTS(SELECT 1 FROM organizations WHERE is_deleted = false) INTO has_orgs;
  SELECT EXISTS(SELECT 1 FROM organization_members) INTO has_members;
  SELECT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organizations') INTO has_policies;
  SELECT rowsecurity INTO rls_enabled FROM pg_tables WHERE tablename = 'organizations' AND schemaname = 'public';
  
  -- Rapport
  IF NOT has_orgs THEN
    RAISE NOTICE '❌ PROBLÈME 1 : Aucune organisation dans la base';
    RAISE NOTICE '   🔧 SOLUTION : Exécutez /create-test-organization.sql';
    RAISE NOTICE '';
  END IF;
  
  IF NOT has_members THEN
    RAISE NOTICE '❌ PROBLÈME 2 : Aucun membre d''organisation';
    RAISE NOTICE '   🔧 SOLUTION : Exécutez /create-test-organization.sql';
    RAISE NOTICE '';
  END IF;
  
  IF rls_enabled AND NOT has_policies THEN
    RAISE NOTICE '⚠️  ALERTE : RLS activé SANS politiques !';
    RAISE NOTICE '   ➡️  Cela bloque TOUT accès aux données';
    RAISE NOTICE '   🔧 SOLUTION : Créez des politiques ou désactivez RLS';
    RAISE NOTICE '';
  END IF;
  
  IF has_orgs AND has_members THEN
    RAISE NOTICE '✅ Base de données : OK';
    RAISE NOTICE '   Les organisations et membres existent';
    RAISE NOTICE '';
    
    IF NOT rls_enabled THEN
      RAISE NOTICE '✅ RLS : Désactivé';
      RAISE NOTICE '   Tout est accessible (mode développement)';
      RAISE NOTICE '';
    ELSIF has_policies THEN
      RAISE NOTICE '✅ RLS : Configuré avec politiques';
      RAISE NOTICE '   Vérifiez que les politiques sont correctes ci-dessus';
      RAISE NOTICE '';
    END IF;
  END IF;
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- 5. Exemple de politiques recommandées
DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '💡 POLITIQUES RLS RECOMMANDÉES :';
  RAISE NOTICE '';
  RAISE NOTICE '   Pour la table "organizations" :';
  RAISE NOTICE '';
  RAISE NOTICE '   CREATE POLICY "Users can view their organizations"';
  RAISE NOTICE '   ON organizations FOR SELECT';
  RAISE NOTICE '   USING (';
  RAISE NOTICE '     id IN (';
  RAISE NOTICE '       SELECT organization_id FROM organization_members';
  RAISE NOTICE '       WHERE user_id = auth.uid()';
  RAISE NOTICE '     )';
  RAISE NOTICE '   );';
  RAISE NOTICE '';
  RAISE NOTICE '   Pour la table "organization_members" :';
  RAISE NOTICE '';
  RAISE NOTICE '   CREATE POLICY "Users can view members of their organizations"';
  RAISE NOTICE '   ON organization_members FOR SELECT';
  RAISE NOTICE '   USING (';
  RAISE NOTICE '     organization_id IN (';
  RAISE NOTICE '       SELECT organization_id FROM organization_members';
  RAISE NOTICE '       WHERE user_id = auth.uid()';
  RAISE NOTICE '     )';
  RAISE NOTICE '   );';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;
