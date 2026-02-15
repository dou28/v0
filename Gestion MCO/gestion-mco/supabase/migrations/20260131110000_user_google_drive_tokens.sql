-- Table pour stocker le refresh_token Google Drive (connexion permanente)
CREATE TABLE IF NOT EXISTS public.user_google_drive_tokens (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  refresh_token TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_google_drive_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own google drive tokens" ON public.user_google_drive_tokens;
CREATE POLICY "Users can manage own google drive tokens"
  ON public.user_google_drive_tokens
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
