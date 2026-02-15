-- ============================================
-- SCRIPT SQL DE RÉPARATION COMPLÈTE FINALE
-- Pour corriger TOUTES les erreurs 400 et 406
-- Généré le 24/01/2026
-- ============================================

-- ============================================
-- PARTIE 1: Vérifier et corriger les politiques RLS
-- ============================================

-- Supprimer TOUTES les politiques existantes
DROP POLICY IF EXISTS "Access clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users on clients" ON public.clients;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients" ON public.clients;

DROP POLICY IF EXISTS "Access interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users on interventions" ON public.interventions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.interventions;
DROP POLICY IF EXISTS "interventions_delete" ON public.interventions;
DROP POLICY IF EXISTS "interventions_insert" ON public.interventions;
DROP POLICY IF EXISTS "interventions_select" ON public.interventions;
DROP POLICY IF EXISTS "interventions_update" ON public.interventions;

-- S'assurer que RLS est activé
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.interventions ENABLE ROW LEVEL SECURITY;

-- Créer des politiques très permissives pour tester (auth.uid() IS NOT NULL)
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
-- PARTIE 2: Vérifier que toutes les colonnes existent
-- ============================================

-- Colonnes utilisées dans DataContext.tsx pour interventions SELECT:
-- id, vehicule_id, type, description, lieu, organization_id, created_at, cout, factures, pieces_changees

-- Colonnes utilisées dans MaintenanceManager.tsx pour interventions INSERT:
-- organization_id, client_id, vehicule_id, type, date, kilometrage, description, lieu, pieces, cout, cout_total, factures, status, priority, prestations_json

-- Vérifier et ajouter les colonnes manquantes
DO $$ 
DECLARE
  missing_columns TEXT[] := ARRAY[
    'description', 'descriptif', 'status', 'statut', 'lieu', 'factures',
    'client_id', 'kilometrage', 'pieces', 'cout', 'cout_total', 
    'priority', 'prestations_json', 'pieces_changees'
  ];
  col TEXT;
BEGIN
  FOREACH col IN ARRAY missing_columns
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'interventions' 
      AND column_name = col
    ) THEN
      CASE col
        WHEN 'description' THEN
          ALTER TABLE public.interventions ADD COLUMN description TEXT;
        WHEN 'descriptif' THEN
          ALTER TABLE public.interventions ADD COLUMN descriptif TEXT DEFAULT 'Aucune description';
        WHEN 'status' THEN
          ALTER TABLE public.interventions ADD COLUMN status TEXT;
        WHEN 'statut' THEN
          ALTER TABLE public.interventions ADD COLUMN statut TEXT DEFAULT 'en_cours';
        WHEN 'lieu' THEN
          ALTER TABLE public.interventions ADD COLUMN lieu TEXT;
        WHEN 'factures' THEN
          ALTER TABLE public.interventions ADD COLUMN factures TEXT;
        WHEN 'client_id' THEN
          ALTER TABLE public.interventions ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;
        WHEN 'kilometrage' THEN
          ALTER TABLE public.interventions ADD COLUMN kilometrage NUMERIC DEFAULT 0;
        WHEN 'pieces' THEN
          ALTER TABLE public.interventions ADD COLUMN pieces TEXT;
        WHEN 'cout' THEN
          ALTER TABLE public.interventions ADD COLUMN cout TEXT;
        WHEN 'cout_total' THEN
          ALTER TABLE public.interventions ADD COLUMN cout_total NUMERIC;
        WHEN 'priority' THEN
          ALTER TABLE public.interventions ADD COLUMN priority TEXT DEFAULT 'medium';
        WHEN 'prestations_json' THEN
          ALTER TABLE public.interventions ADD COLUMN prestations_json JSONB;
        WHEN 'pieces_changees' THEN
          ALTER TABLE public.interventions ADD COLUMN pieces_changees TEXT;
      END CASE;
      
      RAISE NOTICE 'Colonne % ajoutée', col;
    END IF;
  END LOOP;
END $$;

-- ============================================
-- PARTIE 3: S'assurer que les colonnes NOT NULL ont des valeurs par défaut
-- ============================================

-- Ajouter valeur par défaut pour descriptif si NOT NULL sans défaut
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'descriptif'
    AND is_nullable = 'NO'
    AND column_default IS NULL
  ) THEN
    ALTER TABLE public.interventions 
    ALTER COLUMN descriptif SET DEFAULT 'Aucune description';
    RAISE NOTICE 'Valeur par défaut ajoutée à descriptif';
  END IF;
END $$;

-- Ajouter valeur par défaut pour type si NOT NULL sans défaut
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'interventions' 
    AND column_name = 'type'
    AND is_nullable = 'NO'
    AND column_default IS NULL
  ) THEN
    ALTER TABLE public.interventions 
    ALTER COLUMN type SET DEFAULT 'maintenance';
    RAISE NOTICE 'Valeur par défaut ajoutée à type';
  END IF;
END $$;

-- ============================================
-- PARTIE 4: Vérifier que les triggers existent
-- ============================================

-- Les triggers devraient déjà exister, mais on les recrée au cas où
DROP TRIGGER IF EXISTS trigger_sync_description ON public.interventions;
DROP TRIGGER IF EXISTS trigger_sync_status ON public.interventions;
DROP TRIGGER IF EXISTS trigger_ensure_type ON public.interventions;

-- Recréer les fonctions si elles n'existent pas
CREATE OR REPLACE FUNCTION sync_description_to_descriptif()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.descriptif IS NULL OR NEW.descriptif = '' THEN
    NEW.descriptif = COALESCE(NEW.description, 'Aucune description');
  END IF;
  IF NEW.description IS NULL OR NEW.description = '' THEN
    NEW.description = NEW.descriptif;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sync_status_to_statut()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.statut IS NULL OR NEW.statut = '' THEN
    IF NEW.status IS NOT NULL THEN
      CASE NEW.status
        WHEN 'scheduled' THEN NEW.statut = 'planifie';
        WHEN 'in_progress' THEN NEW.statut = 'en_cours';
        WHEN 'completed' THEN NEW.statut = 'termine';
        WHEN 'cancelled' THEN NEW.statut = 'annule';
        ELSE NEW.statut = COALESCE(NEW.status, 'en_cours');
      END CASE;
    ELSE
      NEW.statut = 'en_cours';
    END IF;
  END IF;
  IF NEW.status IS NULL OR NEW.status = '' THEN
    CASE NEW.statut
      WHEN 'planifie' THEN NEW.status = 'scheduled';
      WHEN 'en_cours' THEN NEW.status = 'in_progress';
      WHEN 'termine' THEN NEW.status = 'completed';
      WHEN 'annule' THEN NEW.status = 'cancelled';
      ELSE NEW.status = COALESCE(NEW.statut, 'in_progress');
    END CASE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION ensure_type_not_null()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type IS NULL OR NEW.type = '' THEN
    NEW.type = 'maintenance';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recréer les triggers
CREATE TRIGGER trigger_sync_description
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_description_to_descriptif();

CREATE TRIGGER trigger_sync_status
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION sync_status_to_statut();

CREATE TRIGGER trigger_ensure_type
  BEFORE INSERT OR UPDATE ON public.interventions
  FOR EACH ROW
  EXECUTE FUNCTION ensure_type_not_null();

-- ============================================
-- PARTIE 5: Vérification finale
-- ============================================

-- Vérifier les colonnes
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'interventions'
  AND column_name IN ('description', 'descriptif', 'status', 'statut', 'type', 'lieu', 'factures', 'client_id', 'kilometrage', 'pieces', 'cout', 'cout_total', 'priority', 'prestations_json', 'pieces_changees')
ORDER BY column_name;

-- Vérifier les politiques RLS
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
-- PARTIE 6: Forcer le rafraîchissement complet
-- ============================================

-- Rafraîchir le cache Supabase plusieurs fois pour être sûr
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(1);
NOTIFY pgrst, 'reload schema';

-- ============================================
-- FIN DU SCRIPT
-- ============================================
-- Ce script :
-- 1. Supprime et recrée les politiques RLS avec auth.uid() IS NOT NULL
-- 2. Vérifie et ajoute toutes les colonnes manquantes
-- 3. Ajoute des valeurs par défaut pour les colonnes NOT NULL
-- 4. Recrée tous les triggers
-- 5. Force un rafraîchissement complet du cache
-- 
-- Après l'exécution :
-- 1. Attendez 60 secondes (plus long que d'habitude)
-- 2. Videz COMPLÈTEMENT le cache du navigateur (Ctrl+Shift+Delete)
--    - Cochez TOUS les types de données
--    - Période : "Toutes les périodes"
-- 3. Fermez complètement le navigateur
-- 4. Rouvrez le navigateur
-- 5. Reconnectez-vous à l'application
-- 6. Rechargez la page (Ctrl+Shift+R)
-- 7. Relancez le diagnostic
-- 
-- Si les erreurs persistent encore, le problème pourrait être :
-- - La session d'authentification n'est pas valide
-- - Les colonnes demandées dans SELECT n'existent toujours pas
-- - Un problème avec Supabase lui-même (redémarrer le projet Supabase)
-- ============================================
