-- ============================================================================
-- MIGRATION : SYSTÈME DE MÉMOIRE IA AUTO-ADAPTATIVE
-- ============================================================================
-- Objectif : Permettre à l'IA d'apprendre des préférences utilisateur
--            et de s'auto-améliorer via feedback
--
-- Tables créées :
-- 1. user_preferences : Préférences et habitudes par utilisateur
-- 2. bot_improvements : Historique des erreurs et corrections
-- 3. conversation_history : Historique des conversations pour contexte
-- ============================================================================

-- ============================================================================
-- TABLE 1 : PRÉFÉRENCES UTILISATEUR
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL UNIQUE,
  
  -- Profil utilisateur
  user_role TEXT DEFAULT 'chauffeur' CHECK (user_role IN ('admin', 'chauffeur', 'gestionnaire')),
  organization_id UUID REFERENCES organizations(id),
  
  -- Préférences de communication
  response_style TEXT DEFAULT 'concis' CHECK (response_style IN ('très_court', 'concis', 'détaillé', 'technique')),
  use_emojis BOOLEAN DEFAULT true,
  language TEXT DEFAULT 'fr',
  
  -- Habitudes de recherche (JSONB pour flexibilité)
  frequent_vehicles JSONB DEFAULT '[]'::jsonb, -- Liste des véhicules souvent consultés
  frequent_queries JSONB DEFAULT '[]'::jsonb, -- Types de questions fréquentes
  preferred_topics JSONB DEFAULT '[]'::jsonb, -- Sujets préférés (maintenance, specs, etc.)
  
  -- Contexte métier
  is_technical_user BOOLEAN DEFAULT false, -- Comprend le jargon technique
  needs_simple_explanations BOOLEAN DEFAULT true,
  
  -- Statistiques d'utilisation
  total_queries INTEGER DEFAULT 0,
  last_query_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX IF NOT EXISTS idx_user_preferences_telegram_id ON user_preferences(telegram_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_org ON user_preferences(organization_id);

-- ============================================================================
-- TABLE 2 : AMÉLIORATIONS BOT (Auto-apprentissage)
-- ============================================================================

CREATE TABLE IF NOT EXISTS bot_improvements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Contexte de l'erreur/amélioration
  telegram_id TEXT NOT NULL,
  conversation_id UUID, -- Lien vers conversation_history
  
  -- Type de feedback
  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('error', 'correction', 'preference', 'praise')),
  
  -- Détails
  user_message TEXT NOT NULL, -- Ce que l'utilisateur a dit
  bot_response TEXT, -- Ce que le bot a répondu
  user_feedback TEXT NOT NULL, -- Feedback de l'utilisateur
  
  -- Correction appliquée
  correction_applied TEXT, -- Comment on a corrigé
  improvement_category TEXT, -- maintenance, specs, search, etc.
  
  -- Métadonnées
  severity TEXT DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  is_resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour analyse
CREATE INDEX IF NOT EXISTS idx_bot_improvements_telegram_id ON bot_improvements(telegram_id);
CREATE INDEX IF NOT EXISTS idx_bot_improvements_type ON bot_improvements(feedback_type);
CREATE INDEX IF NOT EXISTS idx_bot_improvements_category ON bot_improvements(improvement_category);
CREATE INDEX IF NOT EXISTS idx_bot_improvements_unresolved ON bot_improvements(is_resolved) WHERE is_resolved = false;

-- ============================================================================
-- TABLE 3 : HISTORIQUE CONVERSATIONS (Contexte long-terme)
-- ============================================================================

CREATE TABLE IF NOT EXISTS conversation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL,
  chat_id BIGINT NOT NULL,
  
  -- Message
  user_message TEXT NOT NULL,
  bot_response TEXT NOT NULL,
  
  -- Contexte
  intent_detected TEXT, -- maintenance_check, vehicle_info, general
  vehicles_mentioned JSONB DEFAULT '[]'::jsonb, -- IDs des véhicules mentionnés
  
  -- Qualité de la réponse
  was_helpful BOOLEAN, -- Feedback utilisateur
  response_time_ms INTEGER, -- Temps de réponse IA
  
  -- Métadonnées
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour recherche historique
CREATE INDEX IF NOT EXISTS idx_conversation_history_telegram_id ON conversation_history(telegram_id);
CREATE INDEX IF NOT EXISTS idx_conversation_history_created_at ON conversation_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversation_history_intent ON conversation_history(intent_detected);

-- Limiter l'historique à 90 jours pour performance
CREATE INDEX IF NOT EXISTS idx_conversation_history_recent 
ON conversation_history(telegram_id, created_at DESC) 
WHERE created_at > NOW() - INTERVAL '90 days';

-- ============================================================================
-- FONCTION : OBTENIR PRÉFÉRENCES UTILISATEUR
-- ============================================================================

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
  
  -- Si l'utilisateur n'existe pas, retourner valeurs par défaut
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

-- ============================================================================
-- FONCTION : METTRE À JOUR PRÉFÉRENCES UTILISATEUR
-- ============================================================================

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

-- ============================================================================
-- FONCTION : ENREGISTRER FEEDBACK UTILISATEUR
-- ============================================================================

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

-- ============================================================================
-- FONCTION : OBTENIR ERREURS RÉCENTES (Pour contexte IA)
-- ============================================================================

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

-- ============================================================================
-- FONCTION : ENREGISTRER CONVERSATION
-- ============================================================================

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
  
  -- Mettre à jour statistiques utilisateur
  UPDATE user_preferences
  SET total_queries = total_queries + 1,
      last_query_at = NOW()
  WHERE telegram_id = p_telegram_id;
  
  RETURN v_conversation_id;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- FONCTION : OBTENIR CONTEXTE CONVERSATION RÉCENT
-- ============================================================================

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

-- ============================================================================
-- TRIGGER : AUTO-DÉTECTION PROFIL UTILISATEUR
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_detect_user_profile()
RETURNS TRIGGER AS $$
DECLARE
  v_technical_keywords TEXT[] := ARRAY['pression', 'couple', 'cylindrée', 'injection', 'turbo', 'FAP', 'EGR'];
  v_is_technical BOOLEAN := false;
  v_keyword TEXT;
BEGIN
  -- Détecter si l'utilisateur utilise du vocabulaire technique
  FOREACH v_keyword IN ARRAY v_technical_keywords
  LOOP
    IF NEW.user_message ILIKE '%' || v_keyword || '%' THEN
      v_is_technical := true;
      EXIT;
    END IF;
  END LOOP;
  
  -- Mettre à jour le profil si détection
  IF v_is_technical THEN
    UPDATE user_preferences
    SET is_technical_user = true,
        needs_simple_explanations = false,
        updated_at = NOW()
    WHERE telegram_id = NEW.telegram_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_detect_user_profile
AFTER INSERT ON conversation_history
FOR EACH ROW
EXECUTE FUNCTION auto_detect_user_profile();

-- ============================================================================
-- FONCTION : NETTOYAGE AUTOMATIQUE (Maintenance)
-- ============================================================================

CREATE OR REPLACE FUNCTION cleanup_old_conversations()
RETURNS INTEGER AS $$
DECLARE
  v_deleted_count INTEGER;
BEGIN
  -- Supprimer conversations > 90 jours
  DELETE FROM conversation_history
  WHERE created_at < NOW() - INTERVAL '90 days';
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RAISE NOTICE '🧹 Nettoyage conversations : % entrées supprimées', v_deleted_count;
  
  RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- VÉRIFICATION POST-MIGRATION
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '🧠 SYSTÈME DE MÉMOIRE IA INSTALLÉ';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Tables créées :';
  RAISE NOTICE '   - user_preferences : Préférences et habitudes utilisateur';
  RAISE NOTICE '   - bot_improvements : Historique erreurs et corrections';
  RAISE NOTICE '   - conversation_history : Historique conversations';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Fonctions créées :';
  RAISE NOTICE '   - get_user_preferences(telegram_id)';
  RAISE NOTICE '   - update_user_preferences(telegram_id, ...)';
  RAISE NOTICE '   - record_user_feedback(telegram_id, ...)';
  RAISE NOTICE '   - get_recent_errors(telegram_id)';
  RAISE NOTICE '   - record_conversation(telegram_id, ...)';
  RAISE NOTICE '   - get_recent_conversation_context(telegram_id)';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Triggers créés :';
  RAISE NOTICE '   - Auto-détection profil utilisateur (vocabulaire technique)';
  RAISE NOTICE '';
  RAISE NOTICE '============================================================================';
END $$;
