-- ============================================================================
-- TABLE USER_SESSIONS - Persistance cache multi-sélection
-- ============================================================================
-- Stocke le cache de sélection multiple pour éviter "Session expirée"
-- ============================================================================

-- Créer la table si elle n'existe pas
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL UNIQUE,
  current_org_id UUID,
  multi_select_cache JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_user_sessions_telegram_id ON user_sessions(telegram_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_updated_at ON user_sessions(updated_at);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_user_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS trigger_update_user_sessions_updated_at ON user_sessions;
CREATE TRIGGER trigger_update_user_sessions_updated_at
  BEFORE UPDATE ON user_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_user_sessions_updated_at();

-- Nettoyer les sessions anciennes (> 24h)
CREATE OR REPLACE FUNCTION cleanup_old_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions 
  WHERE updated_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ TABLE USER_SESSIONS CRÉÉE';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Colonnes :';
  RAISE NOTICE '  • telegram_id (TEXT) - ID Telegram unique';
  RAISE NOTICE '  • current_org_id (UUID) - Organisation actuelle';
  RAISE NOTICE '  • multi_select_cache (JSONB) - Cache sélection';
  RAISE NOTICE '  • created_at, updated_at (TIMESTAMPTZ)';
  RAISE NOTICE '';
  RAISE NOTICE 'Le cache multi-sélection persiste maintenant !';
  RAISE NOTICE 'Plus de "Session expirée" 🎯';
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
END $$;
