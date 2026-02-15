-- Table pour enregistrer le premier utilisateur Telegram comme Admin (un seul autorisé)
CREATE TABLE IF NOT EXISTS public.telegram_admin (
  telegram_id TEXT PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.telegram_admin IS 'Premier utilisateur Telegram enregistré = Admin autorisé pour le bot';

-- RLS : lecture/écriture uniquement via service role (Edge Function)
ALTER TABLE public.telegram_admin ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access telegram_admin" ON public.telegram_admin;
CREATE POLICY "Service role full access telegram_admin"
  ON public.telegram_admin
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Cache court pour le payload "Format WhatsApp" (callback bouton Telegram, 64 bytes max)
CREATE TABLE IF NOT EXISTS public.telegram_message_cache (
  chat_id TEXT PRIMARY KEY,
  payload_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.telegram_message_cache IS 'Dernier payload Format WhatsApp par chat, pour le bouton Renvoyer';

ALTER TABLE public.telegram_message_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access telegram_message_cache" ON public.telegram_message_cache;
CREATE POLICY "Service role full access telegram_message_cache"
  ON public.telegram_message_cache
  FOR ALL
  USING (true)
  WITH CHECK (true);
