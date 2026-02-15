# telegram-daily-alerts

Edge Function **Cron** : chaque matin, vérifie les dates de **CT**, **VP** et **Mines** des véhicules et envoie une alerte Telegram à l’Admin si une date expire dans moins de 30 jours. Chaque alerte inclut un bouton **« 📅 Reporté / Fait »** pour reporter la date d’un an depuis Telegram.

## Prérequis

- Migration appliquée : `telegram_admin.chat_id` et `vehicles.date_mines` (voir `20260131160000_telegram_chat_id_and_date_mines.sql`).
- L’Admin a déjà envoyé au moins un message au bot (pour enregistrer `chat_id`).
- Secrets définis : `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

## Déploiement

```bash
cd "Gestion MCO/gestion-mco"
supabase functions deploy telegram-daily-alerts --no-verify-jwt
```

## Planification (Cron)

### Option 1 : pg_cron + pg_net (Supabase)

1. Activer les extensions dans le projet Supabase : **Database → Extensions** → `pg_cron`, `pg_net`.
2. Stocker l’URL et la clé dans le Vault (Dashboard → Project Settings → Vault), puis exécuter le script SQL fourni dans `cron-schedule.sql` (à adapter avec le nom du job et l’heure souhaitée).

### Option 2 : Cron externe

Appeler chaque matin (ex. 8h) :

```bash
curl -X POST "https://VOTRE_PROJECT_REF.supabase.co/functions/v1/telegram-daily-alerts" \
  -H "Authorization: Bearer VOTRE_ANON_KEY" \
  -H "Content-Type: application/json"
```

Ou utiliser un service type cron-job.org / GitHub Actions pour faire ce POST quotidiennement.

## Comportement

- Récupère tous les `telegram_admin` ayant un `chat_id`.
- Pour chaque organisation, récupère les véhicules avec `controle_technique`, `date_vp` ou `date_mines` renseignés.
- Pour chaque date qui expire entre **aujourd’hui** et **aujourd’hui + 30 jours**, envoie un message à l’Admin avec le détail du véhicule et le bouton **« 📅 Reporté / Fait »**.
- Le webhook `telegram-webhook` gère le callback : clic sur le bouton → mise à jour de la date (+1 an) en BDD et édition du message en **« ✅ Reporté / Fait → nouvelle date : YYYY-MM-DD »**.
