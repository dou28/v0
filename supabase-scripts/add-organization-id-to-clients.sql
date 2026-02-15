-- ============================================================================
-- 🔧 AJOUT DE organization_id À LA TABLE clients
-- ============================================================================
-- Date: 21 janvier 2026
-- Ce script ajoute la colonne organization_id à la table clients si elle n'existe pas
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 AJOUT DE organization_id À LA TABLE clients';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Vérifier si la colonne existe déjà
DO $$
DECLARE
  column_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'clients' 
      AND column_name = 'organization_id'
  ) INTO column_exists;
  
  IF NOT column_exists THEN
    -- Ajouter la colonne organization_id
    ALTER TABLE public.clients
      ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
    
    RAISE NOTICE '   ✅ Colonne organization_id ajoutée à la table clients';
    RAISE NOTICE '';
    RAISE NOTICE '   ⚠️  ATTENTION : Les enregistrements existants auront organization_id = NULL';
    RAISE NOTICE '   ⚠️  Vous devrez peut-être mettre à jour les données existantes manuellement';
    RAISE NOTICE '';
  ELSE
    RAISE NOTICE '   ℹ️  La colonne organization_id existe déjà dans la table clients';
  END IF;
END $$;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_clients_organization_id 
  ON public.clients(organization_id);

DO $$ BEGIN
  RAISE NOTICE '   ✅ Index idx_clients_organization_id créé (ou déjà existant)';
END $$;

-- ============================================================================
-- RÉSUMÉ
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ TERMINÉ !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 PROCHAINES ÉTAPES :';
  RAISE NOTICE '   1. Si des enregistrements existent, mettez à jour organization_id';
  RAISE NOTICE '   2. Exécutez fix-client-policies-direct.sql pour corriger les RLS';
  RAISE NOTICE '   3. Relancez le Supabase Linter pour vérifier';
  RAISE NOTICE '';
END $$;
