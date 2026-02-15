-- Planification des alertes Telegram (CT/VP/Mines) chaque matin à 8h (Paris = 7h UTC en hiver, 6h UTC en été)
-- Prérequis : extensions pg_cron et pg_net activées ; secrets dans le Vault (voir README).

-- 1. Créer les secrets dans le Vault (Dashboard → Project Settings → Vault) :
--    - project_url : https://VOTRE_PROJECT_REF.supabase.co
--    - anon_key : votre clé anon (publishable)

-- 2. Exemple de planification (8h Paris ≈ 7h UTC en hiver) :
/*
SELECT cron.schedule(
  'telegram-daily-alerts',
  '0 7 * * *',
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url') || '/functions/v1/telegram-daily-alerts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'anon_key')
    ),
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
*/

-- Déscheduler (si besoin) :
-- SELECT cron.unschedule('telegram-daily-alerts');
