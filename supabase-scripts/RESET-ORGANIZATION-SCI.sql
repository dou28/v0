-- 🧹 RESET COMPLET DE L'ORGANISATION "SCI"
-- Ce script vide toutes les données de l'organisation sans la supprimer

-- ⚠️ ATTENTION : Remplacez l'ID ci-dessous par l'ID de votre organisation "SCI"
-- Vous pouvez le trouver dans la console : organizationId = 5e3290a1-c9d9-4585-87ba-b1d526437cd6

DO $$
DECLARE
  org_id UUID := '5e3290a1-c9d9-4585-87ba-b1d526437cd6'; -- ID de SCI
  deleted_count INTEGER;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '🧹 NETTOYAGE ORGANISATION "SCI"';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';

  -- 1️⃣ Supprimer les clients
  DELETE FROM public.clients WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Clients supprimés : %', deleted_count;

  -- 2️⃣ Supprimer les prestations
  DELETE FROM public.prestations WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Prestations supprimées : %', deleted_count;

  -- 3️⃣ Supprimer les interventions
  DELETE FROM public.interventions WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Interventions supprimées : %', deleted_count;

  -- 4️⃣ Supprimer les véhicules
  DELETE FROM public.vehicles WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Véhicules supprimés : %', deleted_count;

  -- 5️⃣ Supprimer les chauffeurs
  DELETE FROM public.drivers WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Chauffeurs supprimés : %', deleted_count;

  -- 6️⃣ Supprimer les notes
  DELETE FROM public.notes WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Notes supprimées : %', deleted_count;

  -- 7️⃣ Supprimer les documents
  DELETE FROM public.documents WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Documents supprimés : %', deleted_count;

  -- 8️⃣ Supprimer les assignments chauffeurs
  DELETE FROM public.driver_assignments WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Assignments supprimés : %', deleted_count;

  -- 9️⃣ Supprimer les boîtiers géolocalisation
  DELETE FROM public.geolocalization_devices WHERE organization_id = org_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE '✅ Géolocalisation supprimée : %', deleted_count;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ ORGANISATION "SCI" NETTOYÉE !';
  RAISE NOTICE '';
  RAISE NOTICE '📊 L''organisation "SCI" est maintenant vide.';
  RAISE NOTICE '🚀 Vous pouvez repartir de zéro !';
  RAISE NOTICE '========================================';
END $$;
