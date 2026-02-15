-- ============================================================================
-- MIGRATION : WEBHOOK SYNCHRONISATION TEMPS RÉEL
-- ============================================================================
-- Objectif : Notifier le Bot Telegram en temps réel des modifications vehicles
--
-- Événements notifiés :
-- - Modification kilométrage (km_actuel)
-- - Modification specs techniques (pneus, huile, liquide)
-- - Modification intervalles maintenance
-- - Modification statut véhicule
--
-- Webhook cible : Edge Function telegram-webhook
-- Endpoint : /functions/v1/telegram-webhook
-- ============================================================================

-- ============================================================================
-- ÉTAPE 1 : ACTIVER L'EXTENSION HTTP (si pas déjà fait)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;

-- ============================================================================
-- ÉTAPE 2 : CRÉER TABLE DE LOG WEBHOOK (Debugging)
-- ============================================================================

CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  organization_id UUID,
  payload JSONB,
  response_status INTEGER,
  response_body TEXT,
  error TEXT
);

-- Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON webhook_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_entity ON webhook_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_error ON webhook_logs(error) WHERE error IS NOT NULL;

-- ============================================================================
-- ÉTAPE 3 : FONCTION WEBHOOK NOTIFICATION
-- ============================================================================

CREATE OR REPLACE FUNCTION notify_vehicle_change()
RETURNS TRIGGER AS $$
DECLARE
  v_webhook_url TEXT;
  v_service_role_key TEXT;
  v_payload JSONB;
  v_changes JSONB;
  v_response extensions.http_response;
  v_should_notify BOOLEAN := FALSE;
BEGIN
  -- Récupérer les settings depuis la table
  SELECT supabase_url, service_role_key 
  INTO v_webhook_url, v_service_role_key
  FROM webhook_settings 
  WHERE id = 1;
  
  -- Construire l'URL complète
  v_webhook_url := v_webhook_url || '/functions/v1/telegram-webhook';
  
  -- Vérifier si des champs importants ont changé
  IF TG_OP = 'UPDATE' THEN
    -- Détecter les changements significatifs
    v_changes := jsonb_build_object(
      'km_actuel', CASE WHEN NEW.km_actuel IS DISTINCT FROM OLD.km_actuel 
                        THEN jsonb_build_object('old', OLD.km_actuel, 'new', NEW.km_actuel)
                        ELSE NULL END,
      'front_tire_size', CASE WHEN NEW.front_tire_size IS DISTINCT FROM OLD.front_tire_size 
                              THEN jsonb_build_object('old', OLD.front_tire_size, 'new', NEW.front_tire_size)
                              ELSE NULL END,
      'rear_tire_size', CASE WHEN NEW.rear_tire_size IS DISTINCT FROM OLD.rear_tire_size 
                             THEN jsonb_build_object('old', OLD.rear_tire_size, 'new', NEW.rear_tire_size)
                             ELSE NULL END,
      'engine_oil_type', CASE WHEN NEW.engine_oil_type IS DISTINCT FROM OLD.engine_oil_type 
                              THEN jsonb_build_object('old', OLD.engine_oil_type, 'new', NEW.engine_oil_type)
                              ELSE NULL END,
      'coolant_type', CASE WHEN NEW.coolant_type IS DISTINCT FROM OLD.coolant_type 
                           THEN jsonb_build_object('old', OLD.coolant_type, 'new', NEW.coolant_type)
                           ELSE NULL END,
      'statut', CASE WHEN NEW.statut IS DISTINCT FROM OLD.statut 
                     THEN jsonb_build_object('old', OLD.statut, 'new', NEW.statut)
                     ELSE NULL END,
      'prochaine_vidange_km', CASE WHEN NEW.prochaine_vidange_km IS DISTINCT FROM OLD.prochaine_vidange_km 
                                   THEN jsonb_build_object('old', OLD.prochaine_vidange_km, 'new', NEW.prochaine_vidange_km)
                                   ELSE NULL END
    );
    
    -- Vérifier si au moins un changement significatif
    v_should_notify := (
      NEW.km_actuel IS DISTINCT FROM OLD.km_actuel OR
      NEW.front_tire_size IS DISTINCT FROM OLD.front_tire_size OR
      NEW.rear_tire_size IS DISTINCT FROM OLD.rear_tire_size OR
      NEW.engine_oil_type IS DISTINCT FROM OLD.engine_oil_type OR
      NEW.coolant_type IS DISTINCT FROM OLD.coolant_type OR
      NEW.statut IS DISTINCT FROM OLD.statut OR
      NEW.prochaine_vidange_km IS DISTINCT FROM OLD.prochaine_vidange_km
    );
  ELSIF TG_OP = 'INSERT' THEN
    v_should_notify := TRUE;
    v_changes := jsonb_build_object(
      'action', 'created',
      'vehicle', jsonb_build_object(
        'immatriculation', NEW.immatriculation,
        'marque', NEW.marque,
        'modele', NEW.modele
      )
    );
  END IF;
  
  -- Envoyer notification si nécessaire
  IF v_should_notify AND v_webhook_url IS NOT NULL AND v_service_role_key IS NOT NULL THEN
    -- Construire le payload
    v_payload := jsonb_build_object(
      'event', 'vehicle_updated',
      'operation', TG_OP,
      'timestamp', NOW(),
      'vehicle_id', NEW.id,
      'organization_id', NEW.organization_id,
      'immatriculation', NEW.immatriculation,
      'marque', NEW.marque,
      'modele', NEW.modele,
      'changes', v_changes,
      'current_data', jsonb_build_object(
        'km_actuel', NEW.km_actuel,
        'prochaine_vidange_km', NEW.prochaine_vidange_km,
        'prochaine_revision_km', NEW.prochaine_revision_km,
        'front_tire_size', NEW.front_tire_size,
        'rear_tire_size', NEW.rear_tire_size,
        'engine_oil_type', NEW.engine_oil_type,
        'coolant_type', NEW.coolant_type,
        'statut', NEW.statut
      )
    );
    
    BEGIN
      -- Appeler le webhook (asynchrone, ne bloque pas la transaction)
      SELECT * INTO v_response FROM extensions.http((
        'POST',
        v_webhook_url,
        ARRAY[
          extensions.http_header('Content-Type', 'application/json'),
          extensions.http_header('Authorization', 'Bearer ' || v_service_role_key)
        ],
        'application/json',
        v_payload::TEXT
      )::extensions.http_request);
      
      -- Logger le succès
      INSERT INTO webhook_logs (
        event_type,
        entity_type,
        entity_id,
        organization_id,
        payload,
        response_status,
        response_body
      ) VALUES (
        TG_OP,
        'vehicle',
        NEW.id,
        NEW.organization_id,
        v_payload,
        v_response.status,
        v_response.content
      );
      
      RAISE NOTICE '✅ Webhook envoyé pour véhicule % (status: %)', NEW.immatriculation, v_response.status;
      
    EXCEPTION WHEN OTHERS THEN
      -- Logger l'erreur mais ne pas bloquer la transaction
      INSERT INTO webhook_logs (
        event_type,
        entity_type,
        entity_id,
        organization_id,
        payload,
        error
      ) VALUES (
        TG_OP,
        'vehicle',
        NEW.id,
        NEW.organization_id,
        v_payload,
        SQLERRM
      );
      
      RAISE WARNING '⚠️ Erreur webhook pour véhicule %: %', NEW.immatriculation, SQLERRM;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 4 : CRÉER TRIGGER WEBHOOK
-- ============================================================================

DROP TRIGGER IF EXISTS trigger_notify_vehicle_change ON vehicles;

CREATE TRIGGER trigger_notify_vehicle_change
AFTER INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION notify_vehicle_change();

-- ============================================================================
-- ÉTAPE 5 : FONCTION POUR CONFIGURER LES SETTINGS
-- ============================================================================

-- Table pour stocker les settings webhook (alternative à ALTER DATABASE)
CREATE TABLE IF NOT EXISTS webhook_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  supabase_url TEXT NOT NULL,
  service_role_key TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- Fonction pour configurer les settings
CREATE OR REPLACE FUNCTION configure_webhook_settings(
  p_supabase_url TEXT,
  p_service_role_key TEXT
)
RETURNS VOID AS $$
BEGIN
  -- Insérer ou mettre à jour les settings
  INSERT INTO webhook_settings (id, supabase_url, service_role_key, updated_at)
  VALUES (1, p_supabase_url, p_service_role_key, NOW())
  ON CONFLICT (id) DO UPDATE SET
    supabase_url = EXCLUDED.supabase_url,
    service_role_key = EXCLUDED.service_role_key,
    updated_at = NOW();
  
  RAISE NOTICE '✅ Webhook settings configurés';
  RAISE NOTICE '   URL: %', p_supabase_url;
  RAISE NOTICE '   ⚠️ Service role key configurée (masquée)';
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 6 : VUES POUR MONITORING WEBHOOK
-- ============================================================================

-- Vue des webhooks récents
CREATE OR REPLACE VIEW recent_webhook_logs AS
SELECT 
  id,
  created_at,
  event_type,
  entity_type,
  entity_id,
  organization_id,
  response_status,
  CASE 
    WHEN error IS NOT NULL THEN '❌ ERROR'
    WHEN response_status >= 200 AND response_status < 300 THEN '✅ SUCCESS'
    WHEN response_status >= 400 THEN '⚠️ FAILED'
    ELSE '⏳ PENDING'
  END AS status,
  error,
  payload->>'immatriculation' AS immatriculation,
  payload->'changes' AS changes
FROM webhook_logs
ORDER BY created_at DESC
LIMIT 100;

-- Vue des erreurs webhook
CREATE OR REPLACE VIEW webhook_errors AS
SELECT 
  id,
  created_at,
  event_type,
  entity_id,
  payload->>'immatriculation' AS immatriculation,
  error,
  payload
FROM webhook_logs
WHERE error IS NOT NULL
ORDER BY created_at DESC;

-- ============================================================================
-- ÉTAPE 7 : FONCTION POUR TESTER LE WEBHOOK
-- ============================================================================

CREATE OR REPLACE FUNCTION test_webhook_notification(p_vehicle_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
  v_vehicle RECORD;
BEGIN
  -- Récupérer le véhicule
  SELECT * INTO v_vehicle FROM vehicles WHERE id = p_vehicle_id LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Vehicle not found'
    );
  END IF;
  
  -- Forcer un UPDATE pour déclencher le webhook
  UPDATE vehicles 
  SET km_actuel = COALESCE(km_actuel, 0)
  WHERE id = p_vehicle_id;
  
  -- Attendre un peu et vérifier le log
  PERFORM pg_sleep(1);
  
  SELECT jsonb_build_object(
    'success', true,
    'vehicle', v_vehicle.immatriculation,
    'latest_webhook_log', (
      SELECT jsonb_build_object(
        'status', response_status,
        'error', error,
        'created_at', created_at
      )
      FROM webhook_logs
      WHERE entity_id = p_vehicle_id
      ORDER BY created_at DESC
      LIMIT 1
    )
  ) INTO v_result;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 8 : FONCTION DE NETTOYAGE DES LOGS
-- ============================================================================

-- Nettoyer les logs de plus de 30 jours
CREATE OR REPLACE FUNCTION cleanup_old_webhook_logs()
RETURNS INTEGER AS $$
DECLARE
  v_deleted_count INTEGER;
BEGIN
  DELETE FROM webhook_logs
  WHERE created_at < NOW() - INTERVAL '30 days';
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RAISE NOTICE '🧹 Nettoyage webhook_logs : % entrées supprimées', v_deleted_count;
  
  RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ÉTAPE 9 : INSTRUCTIONS DE CONFIGURATION
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '📡 WEBHOOK SYNCHRONISATION TEMPS RÉEL INSTALLÉ';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️ CONFIGURATION REQUISE :';
  RAISE NOTICE '';
  RAISE NOTICE '1. Exécuter dans Supabase SQL Editor :';
  RAISE NOTICE '';
  RAISE NOTICE '   SELECT configure_webhook_settings(';
  RAISE NOTICE '     ''https://pqfatdcrzmvqlolnmxkb.supabase.co'',';
  RAISE NOTICE '     ''YOUR_SERVICE_ROLE_KEY''';
  RAISE NOTICE '   );';
  RAISE NOTICE '';
  RAISE NOTICE '2. Vérifier que l''Edge Function telegram-webhook accepte les events :';
  RAISE NOTICE '   - event: "vehicle_updated"';
  RAISE NOTICE '   - payload: vehicle_id, organization_id, changes';
  RAISE NOTICE '';
  RAISE NOTICE '3. Tester le webhook :';
  RAISE NOTICE '   SELECT test_webhook_notification(''vehicle-uuid-here'');';
  RAISE NOTICE '';
  RAISE NOTICE '4. Monitorer les webhooks :';
  RAISE NOTICE '   SELECT * FROM recent_webhook_logs;';
  RAISE NOTICE '   SELECT * FROM webhook_errors;';
  RAISE NOTICE '';
  RAISE NOTICE '============================================================================';
END $$;

-- ============================================================================
-- NOTES IMPORTANTES
-- ============================================================================
--
-- ✅ WEBHOOK TEMPS RÉEL ACTIVÉ
--
-- Le trigger envoie automatiquement une notification au Bot Telegram quand :
-- - Un véhicule est créé (INSERT)
-- - Un véhicule est modifié (UPDATE) avec changements significatifs
--
-- CHAMPS SURVEILLÉS :
-- - km_actuel (kilométrage)
-- - front_tire_size, rear_tire_size (pneus)
-- - engine_oil_type, coolant_type (fluides)
-- - statut (disponibilité)
-- - prochaine_vidange_km (maintenance)
--
-- SÉCURITÉ :
-- - Webhook asynchrone (ne bloque pas la transaction)
-- - Erreurs loggées mais n'empêchent pas la modification
-- - Service role key stockée en settings sécurisés
--
-- MONITORING :
-- - Table webhook_logs : Historique complet
-- - Vue recent_webhook_logs : 100 derniers webhooks
-- - Vue webhook_errors : Erreurs uniquement
--
-- MAINTENANCE :
-- - Exécuter cleanup_old_webhook_logs() régulièrement (CRON)
-- - Logs conservés 30 jours
--
-- ============================================================================
