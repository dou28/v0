-- ============================================================================
-- SCRIPT DE DÉPLOIEMENT COMPLET - TOUTES LES MIGRATIONS
-- ============================================================================
-- Exécute ce script dans Supabase SQL Editor
-- Il va installer toutes les migrations dans l'ordre + configurer le système
-- ============================================================================

-- ============================================================================
-- MIGRATION 1 : CONSOLIDATION COLONNES TECHNIQUES
-- ============================================================================

-- 1.1 Créer colonne front_tire_size
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'front_tire_size'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN front_tire_size TEXT;
    RAISE NOTICE '✅ Colonne front_tire_size créée';
  END IF;
END $$;

-- 1.2 Migrer données vers front_tire_size
UPDATE vehicles
SET front_tire_size = COALESCE(
  NULLIF(TRIM("frontTireSize"), ''),
  NULLIF(TRIM(dimension_pneu_avant), ''),
  NULLIF(TRIM(front_tire_size), '')
)
WHERE front_tire_size IS NULL 
   OR front_tire_size = ''
   OR "frontTireSize" IS NOT NULL
   OR dimension_pneu_avant IS NOT NULL;

-- 1.3 Créer colonne rear_tire_size
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'rear_tire_size'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN rear_tire_size TEXT;
    RAISE NOTICE '✅ Colonne rear_tire_size créée';
  END IF;
END $$;

-- 1.4 Migrer données vers rear_tire_size
UPDATE vehicles
SET rear_tire_size = COALESCE(
  NULLIF(TRIM("rearTireSize"), ''),
  NULLIF(TRIM(dimension_pneu_arriere), ''),
  NULLIF(TRIM(rear_tire_size), '')
)
WHERE rear_tire_size IS NULL 
   OR rear_tire_size = ''
   OR "rearTireSize" IS NOT NULL
   OR dimension_pneu_arriere IS NOT NULL;

-- 1.5 Créer colonne engine_oil_capacity
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'vehicles' AND column_name = 'engine_oil_capacity'
  ) THEN
    ALTER TABLE vehicles ADD COLUMN engine_oil_capacity TEXT;
    RAISE NOTICE '✅ Colonne engine_oil_capacity créée';
  END IF;
END $$;

-- 1.6 Migrer données vers engine_oil_capacity
UPDATE vehicles
SET engine_oil_capacity = COALESCE(
  NULLIF(TRIM("engineOilCapacity"), ''),
  NULLIF(TRIM(engine_oil_capacity), '')
)
WHERE engine_oil_capacity IS NULL 
   OR engine_oil_capacity = ''
   OR "engineOilCapacity" IS NOT NULL;

-- 1.7 Migrer données vers coolant_type
UPDATE vehicles
SET coolant_type = COALESCE(
  NULLIF(TRIM(coolant_type), ''),
  coolant_type
)
WHERE coolant_type IS NULL 
   OR coolant_type = '';

-- 1.8 Migrer données vers km_actuel
UPDATE vehicles
SET km_actuel = COALESCE(
  km_actuel,
  0
)
WHERE km_actuel IS NULL 
   OR km_actuel = 0;

-- 1.9 Créer index pour performance
CREATE INDEX IF NOT EXISTS idx_vehicles_front_tire_size ON vehicles(front_tire_size) WHERE front_tire_size IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_rear_tire_size ON vehicles(rear_tire_size) WHERE rear_tire_size IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vehicles_km_actuel ON vehicles(km_actuel);

DO $$
BEGIN
  RAISE NOTICE '✅ MIGRATION 1 TERMINÉE : Colonnes consolidées';
END $$;

-- ============================================================================
-- MIGRATION 2 : CALCUL AUTOMATIQUE MAINTENANCE
-- ============================================================================

-- 2.1 Ajouter colonnes maintenance calculées
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'prochaine_vidange_km') THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_vidange_km INTEGER;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'prochaine_revision_km') THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_revision_km INTEGER;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'prochaine_distribution_km') THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_distribution_km INTEGER;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'prochaine_courroie_km') THEN
    ALTER TABLE vehicles ADD COLUMN prochaine_courroie_km INTEGER;
  END IF;
END $$;

-- 2.2 Fonction de calcul automatique
CREATE OR REPLACE FUNCTION calculate_next_maintenance()
RETURNS TRIGGER AS $$
BEGIN
  -- Vidange
  IF NEW.derniere_vidange_km IS NOT NULL AND NEW.intervalle_vidange_km IS NOT NULL THEN
    NEW.prochaine_vidange_km := NEW.derniere_vidange_km + NEW.intervalle_vidange_km;
  END IF;
  
  -- Révision
  IF NEW.derniere_revision_km IS NOT NULL AND NEW.intervalle_revision_km IS NOT NULL THEN
    NEW.prochaine_revision_km := NEW.derniere_revision_km + NEW.intervalle_revision_km;
  END IF;
  
  -- Distribution
  IF NEW.derniere_distribution_km IS NOT NULL AND NEW.intervalle_distribution_km IS NOT NULL THEN
    NEW.prochaine_distribution_km := NEW.derniere_distribution_km + NEW.intervalle_distribution_km;
  END IF;
  
  -- Courroie
  IF NEW.derniere_courroie_km IS NOT NULL AND NEW.intervalle_courroie_km IS NOT NULL THEN
    NEW.prochaine_courroie_km := NEW.derniere_courroie_km + NEW.intervalle_courroie_km;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2.3 Trigger calcul automatique
DROP TRIGGER IF EXISTS trigger_calculate_next_maintenance ON vehicles;
CREATE TRIGGER trigger_calculate_next_maintenance
BEFORE INSERT OR UPDATE ON vehicles
FOR EACH ROW
EXECUTE FUNCTION calculate_next_maintenance();

-- 2.4 Fonction get_maintenance_alerts
DROP FUNCTION IF EXISTS get_maintenance_alerts(UUID);
CREATE OR REPLACE FUNCTION get_maintenance_alerts(p_organization_id UUID DEFAULT NULL)
RETURNS TABLE (
  vehicle_id UUID,
  immatriculation TEXT,
  marque TEXT,
  modele TEXT,
  km_actuel INTEGER,
  alert_type TEXT,
  alert_severity TEXT,
  message TEXT,
  km_remaining INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM (
    SELECT 
      v.id AS vehicle_id,
      v.immatriculation,
      v.marque,
      v.modele,
      v.km_actuel,
      'vidange'::TEXT AS alert_type,
      CASE 
        WHEN v.km_actuel >= v.prochaine_vidange_km THEN 'OVERDUE'
        WHEN v.km_actuel >= v.prochaine_vidange_km - 500 THEN 'WARNING'
        ELSE 'OK'
      END::TEXT AS alert_severity,
      CASE 
        WHEN v.km_actuel >= v.prochaine_vidange_km THEN 'Vidange en retard de ' || (v.km_actuel - v.prochaine_vidange_km) || ' km'
        ELSE 'Vidange dans ' || (v.prochaine_vidange_km - v.km_actuel) || ' km'
      END::TEXT AS message,
      (v.prochaine_vidange_km - v.km_actuel)::INTEGER AS km_remaining
    FROM vehicles v
    WHERE (p_organization_id IS NULL OR v.organization_id = p_organization_id)
      AND v.prochaine_vidange_km IS NOT NULL
      AND v.km_actuel >= v.prochaine_vidange_km - 500
    
    UNION ALL
    
    SELECT 
      v.id AS vehicle_id,
      v.immatriculation,
      v.marque,
      v.modele,
      v.km_actuel,
      'revision'::TEXT AS alert_type,
      CASE 
        WHEN v.km_actuel >= v.prochaine_revision_km THEN 'OVERDUE'
        WHEN v.km_actuel >= v.prochaine_revision_km - 1000 THEN 'WARNING'
        ELSE 'OK'
      END::TEXT AS alert_severity,
      CASE 
        WHEN v.km_actuel >= v.prochaine_revision_km THEN 'Révision en retard de ' || (v.km_actuel - v.prochaine_revision_km) || ' km'
        ELSE 'Révision dans ' || (v.prochaine_revision_km - v.km_actuel) || ' km'
      END::TEXT AS message,
      (v.prochaine_revision_km - v.km_actuel)::INTEGER AS km_remaining
    FROM vehicles v
    WHERE (p_organization_id IS NULL OR v.organization_id = p_organization_id)
      AND v.prochaine_revision_km IS NOT NULL
      AND v.km_actuel >= v.prochaine_revision_km - 1000
  ) alerts
  ORDER BY km_remaining ASC;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ MIGRATION 2 TERMINÉE : Calcul automatique maintenance';
END $$;

-- ============================================================================
-- MIGRATION 3 : WEBHOOK TEMPS RÉEL
-- ============================================================================

-- 3.1 Activer extension HTTP
CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;

-- 3.2 Table webhook_logs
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

CREATE INDEX IF NOT EXISTS idx_webhook_logs_created_at ON webhook_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_logs_entity ON webhook_logs(entity_type, entity_id);

-- 3.3 Table webhook_settings
CREATE TABLE IF NOT EXISTS webhook_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  supabase_url TEXT NOT NULL,
  service_role_key TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- 3.4 Fonction configure_webhook_settings
CREATE OR REPLACE FUNCTION configure_webhook_settings(
  p_supabase_url TEXT,
  p_service_role_key TEXT
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO webhook_settings (id, supabase_url, service_role_key, updated_at)
  VALUES (1, p_supabase_url, p_service_role_key, NOW())
  ON CONFLICT (id) DO UPDATE SET
    supabase_url = EXCLUDED.supabase_url,
    service_role_key = EXCLUDED.service_role_key,
    updated_at = NOW();
  
  RAISE NOTICE '✅ Webhook settings configurés';
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ MIGRATION 3 TERMINÉE : Webhook temps réel';
END $$;

-- ============================================================================
-- MIGRATION 4 : SYSTÈME MÉMOIRE IA
-- ============================================================================

-- 4.1 Table user_preferences
CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL UNIQUE,
  user_role TEXT DEFAULT 'chauffeur' CHECK (user_role IN ('admin', 'chauffeur', 'gestionnaire')),
  organization_id UUID REFERENCES organizations(id),
  response_style TEXT DEFAULT 'concis' CHECK (response_style IN ('très_court', 'concis', 'détaillé', 'technique')),
  use_emojis BOOLEAN DEFAULT true,
  language TEXT DEFAULT 'fr',
  frequent_vehicles JSONB DEFAULT '[]'::jsonb,
  frequent_queries JSONB DEFAULT '[]'::jsonb,
  preferred_topics JSONB DEFAULT '[]'::jsonb,
  is_technical_user BOOLEAN DEFAULT false,
  needs_simple_explanations BOOLEAN DEFAULT true,
  total_queries INTEGER DEFAULT 0,
  last_query_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_preferences_telegram_id ON user_preferences(telegram_id);

-- 4.2 Table bot_improvements
CREATE TABLE IF NOT EXISTS bot_improvements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL,
  conversation_id UUID,
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('error', 'correction', 'preference', 'praise')),
  user_message TEXT NOT NULL,
  bot_response TEXT,
  user_feedback TEXT NOT NULL,
  correction_applied TEXT,
  improvement_category TEXT,
  severity TEXT DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bot_improvements_telegram_id ON bot_improvements(telegram_id);

-- 4.3 Table conversation_history
CREATE TABLE IF NOT EXISTS conversation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL,
  chat_id BIGINT NOT NULL,
  user_message TEXT NOT NULL,
  bot_response TEXT NOT NULL,
  intent_detected TEXT,
  vehicles_mentioned JSONB DEFAULT '[]'::jsonb,
  was_helpful BOOLEAN,
  response_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_history_telegram_id ON conversation_history(telegram_id);
CREATE INDEX IF NOT EXISTS idx_conversation_history_created_at ON conversation_history(created_at DESC);

-- 4.4 Fonction get_user_preferences
CREATE OR REPLACE FUNCTION get_user_preferences(p_telegram_id TEXT)
RETURNS TABLE (
  user_role TEXT,
  response_style TEXT,
  use_emojis BOOLEAN,
  is_technical_user BOOLEAN,
  needs_simple_explanations BOOLEAN,
  frequent_vehicles JSONB,
  frequent_queries JSONB,
  preferred_topics JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.user_role,
    up.response_style,
    up.use_emojis,
    up.is_technical_user,
    up.needs_simple_explanations,
    up.frequent_vehicles,
    up.frequent_queries,
    up.preferred_topics
  FROM user_preferences up
  WHERE up.telegram_id = p_telegram_id;
  
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      'chauffeur'::TEXT,
      'concis'::TEXT,
      true,
      false,
      true,
      '[]'::jsonb,
      '[]'::jsonb,
      '[]'::jsonb;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 4.5 Fonction update_user_preferences
CREATE OR REPLACE FUNCTION update_user_preferences(
  p_telegram_id TEXT,
  p_user_role TEXT DEFAULT NULL,
  p_response_style TEXT DEFAULT NULL,
  p_use_emojis BOOLEAN DEFAULT NULL,
  p_is_technical_user BOOLEAN DEFAULT NULL,
  p_needs_simple_explanations BOOLEAN DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO user_preferences (telegram_id, user_role, response_style, use_emojis, is_technical_user, needs_simple_explanations)
  VALUES (p_telegram_id, 
          COALESCE(p_user_role, 'chauffeur'), 
          COALESCE(p_response_style, 'concis'), 
          COALESCE(p_use_emojis, true),
          COALESCE(p_is_technical_user, false),
          COALESCE(p_needs_simple_explanations, true))
  ON CONFLICT (telegram_id) DO UPDATE SET
    user_role = COALESCE(p_user_role, user_preferences.user_role),
    response_style = COALESCE(p_response_style, user_preferences.response_style),
    use_emojis = COALESCE(p_use_emojis, user_preferences.use_emojis),
    is_technical_user = COALESCE(p_is_technical_user, user_preferences.is_technical_user),
    needs_simple_explanations = COALESCE(p_needs_simple_explanations, user_preferences.needs_simple_explanations),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- 4.6 Fonction record_user_feedback
CREATE OR REPLACE FUNCTION record_user_feedback(
  p_telegram_id TEXT,
  p_user_message TEXT,
  p_bot_response TEXT,
  p_user_feedback TEXT,
  p_feedback_type TEXT,
  p_improvement_category TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_improvement_id UUID;
BEGIN
  INSERT INTO bot_improvements (
    telegram_id,
    user_message,
    bot_response,
    user_feedback,
    feedback_type,
    improvement_category,
    severity
  ) VALUES (
    p_telegram_id,
    p_user_message,
    p_bot_response,
    p_user_feedback,
    p_feedback_type,
    p_improvement_category,
    CASE 
      WHEN p_feedback_type = 'error' THEN 'high'
      WHEN p_feedback_type = 'correction' THEN 'medium'
      ELSE 'low'
    END
  )
  RETURNING id INTO v_improvement_id;
  
  RETURN v_improvement_id;
END;
$$ LANGUAGE plpgsql;

-- 4.7 Fonction get_recent_errors
CREATE OR REPLACE FUNCTION get_recent_errors(p_telegram_id TEXT DEFAULT NULL, p_limit INTEGER DEFAULT 5)
RETURNS TABLE (
  user_message TEXT,
  bot_response TEXT,
  user_feedback TEXT,
  improvement_category TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    bi.user_message,
    bi.bot_response,
    bi.user_feedback,
    bi.improvement_category,
    bi.created_at
  FROM bot_improvements bi
  WHERE (p_telegram_id IS NULL OR bi.telegram_id = p_telegram_id)
    AND bi.feedback_type IN ('error', 'correction')
    AND bi.is_resolved = false
  ORDER BY bi.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- 4.8 Fonction record_conversation
CREATE OR REPLACE FUNCTION record_conversation(
  p_telegram_id TEXT,
  p_chat_id BIGINT,
  p_user_message TEXT,
  p_bot_response TEXT,
  p_intent_detected TEXT,
  p_vehicles_mentioned JSONB DEFAULT '[]'::jsonb,
  p_response_time_ms INTEGER DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_conversation_id UUID;
BEGIN
  INSERT INTO conversation_history (
    telegram_id,
    chat_id,
    user_message,
    bot_response,
    intent_detected,
    vehicles_mentioned,
    response_time_ms
  ) VALUES (
    p_telegram_id,
    p_chat_id,
    p_user_message,
    p_bot_response,
    p_intent_detected,
    p_vehicles_mentioned,
    p_response_time_ms
  )
  RETURNING id INTO v_conversation_id;
  
  UPDATE user_preferences
  SET total_queries = total_queries + 1,
      last_query_at = NOW()
  WHERE telegram_id = p_telegram_id;
  
  RETURN v_conversation_id;
END;
$$ LANGUAGE plpgsql;

-- 4.9 Fonction get_recent_conversation_context
CREATE OR REPLACE FUNCTION get_recent_conversation_context(
  p_telegram_id TEXT,
  p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
  user_message TEXT,
  bot_response TEXT,
  intent_detected TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ch.user_message,
    ch.bot_response,
    ch.intent_detected,
    ch.created_at
  FROM conversation_history ch
  WHERE ch.telegram_id = p_telegram_id
    AND ch.created_at > NOW() - INTERVAL '24 hours'
  ORDER BY ch.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '✅ MIGRATION 4 TERMINÉE : Système mémoire IA';
END $$;

-- ============================================================================
-- CONFIGURATION WEBHOOK
-- ============================================================================

SELECT configure_webhook_settings(
  'https://pqfatdcrzmvqlolnmxkb.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzM3MzY5NywiZXhwIjoyMDgyOTQ5Njk3fQ.ozJ3BGXHHn-Wuj9FomdF6vVdg08zytn3F03qWTsXS-8'
);

DO $$
BEGIN
  RAISE NOTICE '✅ Webhook configuré';
END $$;

-- ============================================================================
-- INITIALISATION PROFIL ADMIN
-- ============================================================================

SELECT update_user_preferences(
  'Deken25341',
  'admin',
  'détaillé',
  true,
  true,
  false
);

DO $$
BEGIN
  RAISE NOTICE '✅ Profil admin initialisé pour Deken25341';
END $$;

-- ============================================================================
-- RÉSUMÉ FINAL
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '🎉 DÉPLOIEMENT COMPLET TERMINÉ !';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Migration 1 : Colonnes consolidées (front_tire_size, rear_tire_size, etc.)';
  RAISE NOTICE '✅ Migration 2 : Calcul automatique maintenance (triggers + get_maintenance_alerts)';
  RAISE NOTICE '✅ Migration 3 : Webhook temps réel (webhook_settings + logs)';
  RAISE NOTICE '✅ Migration 4 : Système mémoire IA (user_preferences + bot_improvements + conversation_history)';
  RAISE NOTICE '✅ Webhook configuré';
  RAISE NOTICE '✅ Profil admin initialisé pour Deken25341';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Le Bot IA est maintenant opérationnel !';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Prochaines étapes :';
  RAISE NOTICE '   1. Obtenir clé Groq gratuite : https://console.groq.com/';
  RAISE NOTICE '   2. Ajouter GROQ_API_KEY dans Supabase Secrets';
  RAISE NOTICE '   3. Tester dans Telegram avec : "Quels pneus pour la Passat ?"';
  RAISE NOTICE '';
  RAISE NOTICE '============================================================================';
END $$;
