-- ============================================================================
-- 🔧 CORRECTION : Clés étrangères non indexées
-- ============================================================================
-- Date: 21 janvier 2026
-- Problème: Clés étrangères sans index = performances sous-optimales
-- Solution: Ajouter des index sur toutes les clés étrangères manquantes
-- ============================================================================

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '🔧 CORRECTION : Clés étrangères non indexées';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- PARTIE 1 : INDEX SUR LES CLÉS ÉTRANGÈRES
-- ============================================================================

-- budget_settings
CREATE INDEX IF NOT EXISTS idx_budget_settings_organization_id 
  ON budget_settings(organization_id);

-- documents
CREATE INDEX IF NOT EXISTS idx_documents_organization_id 
  ON documents(organization_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by 
  ON documents(uploaded_by);

-- driver_assignments
CREATE INDEX IF NOT EXISTS idx_driver_assignments_created_by 
  ON driver_assignments(created_by);

-- drivers
CREATE INDEX IF NOT EXISTS idx_drivers_vehicule_id 
  ON drivers(vehicule_id);

-- expense_categories
CREATE INDEX IF NOT EXISTS idx_expense_categories_organization_id 
  ON expense_categories(organization_id);

-- interventions
CREATE INDEX IF NOT EXISTS idx_interventions_organization_id 
  ON interventions(organization_id);

-- invoices
CREATE INDEX IF NOT EXISTS idx_invoices_created_by 
  ON invoices(created_by);

-- notes
CREATE INDEX IF NOT EXISTS idx_notes_organization_id 
  ON notes(organization_id);

-- organization_settings
CREATE INDEX IF NOT EXISTS idx_organization_settings_updated_by 
  ON organization_settings(updated_by);

-- organizations
CREATE INDEX IF NOT EXISTS idx_organizations_deleted_by 
  ON organizations(deleted_by);

-- planning_categories
CREATE INDEX IF NOT EXISTS idx_planning_categories_organization_id 
  ON planning_categories(organization_id);

-- planning_courses
CREATE INDEX IF NOT EXISTS idx_planning_courses_created_by 
  ON planning_courses(created_by);
CREATE INDEX IF NOT EXISTS idx_planning_courses_recurrence_id 
  ON planning_courses(recurrence_id);
CREATE INDEX IF NOT EXISTS idx_planning_courses_vehicle_id 
  ON planning_courses(vehicle_id);

-- planning_events
CREATE INDEX IF NOT EXISTS idx_planning_events_client_id 
  ON planning_events(client_id);
CREATE INDEX IF NOT EXISTS idx_planning_events_driver_id 
  ON planning_events(driver_id);
CREATE INDEX IF NOT EXISTS idx_planning_events_recurrence_id 
  ON planning_events(recurrence_id);
CREATE INDEX IF NOT EXISTS idx_planning_events_vehicle_id 
  ON planning_events(vehicle_id);

-- planning_recurrences
CREATE INDEX IF NOT EXISTS idx_planning_recurrences_category_id 
  ON planning_recurrences(category_id);
CREATE INDEX IF NOT EXISTS idx_planning_recurrences_created_by 
  ON planning_recurrences(created_by);

-- roles
CREATE INDEX IF NOT EXISTS idx_roles_organization_id 
  ON roles(organization_id);

-- security_alerts
CREATE INDEX IF NOT EXISTS idx_security_alerts_organization_id 
  ON security_alerts(organization_id);

-- taxi_companies
CREATE INDEX IF NOT EXISTS idx_taxi_companies_created_by 
  ON taxi_companies(created_by);

-- transactions
CREATE INDEX IF NOT EXISTS idx_transactions_organization_id 
  ON transactions(organization_id);

-- trips
CREATE INDEX IF NOT EXISTS idx_trips_driver_id 
  ON trips(driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_organization_id 
  ON trips(organization_id);
CREATE INDEX IF NOT EXISTS idx_trips_vehicle_id 
  ON trips(vehicle_id);

-- user_permissions
CREATE INDEX IF NOT EXISTS idx_user_permissions_granted_by 
  ON user_permissions(granted_by);

-- user_profiles
CREATE INDEX IF NOT EXISTS idx_user_profiles_organization_id 
  ON user_profiles(organization_id);

-- vehicle_usage_logs
CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_created_by 
  ON vehicle_usage_logs(created_by);
CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_driver_id 
  ON vehicle_usage_logs(driver_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_usage_logs_user_id 
  ON vehicle_usage_logs(user_id);

-- vehicles_mco
CREATE INDEX IF NOT EXISTS idx_vehicles_mco_client_id 
  ON vehicles_mco(client_id);

DO $$ BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ INDEX CRÉÉS SUR LES CLÉS ÉTRANGÈRES !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📊 RÉSUMÉ :';
  RAISE NOTICE '   ✅ 30+ index créés sur les clés étrangères';
  RAISE NOTICE '   ✅ Performances améliorées pour les requêtes JOIN';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  NOTE : Les index "unused" sont normaux si les';
  RAISE NOTICE '   fonctionnalités correspondantes ne sont pas encore';
  RAISE NOTICE '   utilisées. Vous pouvez les supprimer plus tard si';
  RAISE NOTICE '   nécessaire pour libérer de l''espace.';
  RAISE NOTICE '';
END $$;
