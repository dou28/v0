-- chat_id pour envoyer les alertes Telegram à l'Admin
ALTER TABLE public.telegram_admin
  ADD COLUMN IF NOT EXISTS chat_id TEXT;

COMMENT ON COLUMN public.telegram_admin.chat_id IS 'Chat Telegram de l''Admin (pour envoi des alertes CT/VP/Mines)';

-- date_mines pour les véhicules (contrôle Mines)
ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS date_mines TEXT;

COMMENT ON COLUMN public.vehicles.date_mines IS 'Date de validité du contrôle Mines (véhicules lourds)';
