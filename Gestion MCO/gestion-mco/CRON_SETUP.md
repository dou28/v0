# Configuration CRON pour Alertes Automatiques

## 🔔 Alertes de Validité Quotidiennes

### Étape 1 : Activer l'extension pg_cron

Dans Supabase Dashboard → Database → Extensions :
```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

### Étape 2 : Créer le job CRON

Dans Supabase Dashboard → SQL Editor → New Query :

```sql
-- Alertes quotidiennes à 9h du matin
SELECT cron.schedule(
  'validity-alerts-daily',
  '0 9 * * *', -- Tous les jours à 9h00 UTC
  $$
  SELECT
    net.http_post(
      url := 'https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/validity-alerts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);
```

### Étape 3 : Vérifier le job

```sql
-- Lister tous les jobs CRON
SELECT * FROM cron.job;

-- Voir l'historique d'exécution
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
```

### Étape 4 : Tester manuellement

```sql
-- Exécuter immédiatement (pour test)
SELECT cron.schedule(
  'validity-alerts-test',
  '* * * * *', -- Chaque minute (pour test uniquement)
  $$
  SELECT
    net.http_post(
      url := 'https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/validity-alerts',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);

-- Supprimer le job de test après vérification
SELECT cron.unschedule('validity-alerts-test');
```

## 📊 Configuration des Alertes

Les alertes vérifient automatiquement :

- **Carte Pro** : Expire dans < 30 jours → ⚠️ Alerte
- **FCO** : Expire dans < 60 jours → ⚠️ Alerte
- **Visite Médicale** : Expire dans < 30 jours → ⚠️ Alerte
- **Contrôle Technique** : Expire dans < 30 jours → ⚠️ Alerte

Les notifications sont envoyées directement dans Telegram aux admins de chaque organisation.

## 🔧 Personnalisation

Pour modifier l'heure d'envoi, changez le cron pattern :
- `0 9 * * *` = 9h00 UTC tous les jours
- `0 8 * * 1` = 8h00 UTC tous les lundis
- `0 18 * * 1-5` = 18h00 UTC du lundi au vendredi

## 🚨 Dépannage

Si les alertes ne sont pas envoyées :

1. Vérifier les logs de l'Edge Function :
   ```
   Dashboard → Edge Functions → validity-alerts → Logs
   ```

2. Vérifier que le job CRON s'exécute :
   ```sql
   SELECT * FROM cron.job_run_details 
   WHERE jobname = 'validity-alerts-daily' 
   ORDER BY start_time DESC LIMIT 5;
   ```

3. Tester manuellement l'Edge Function :
   ```bash
   curl -X POST https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/validity-alerts \
     -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
   ```

## ✅ Validation

Après configuration, tu devrais recevoir :
- Un message Telegram chaque jour à 9h si des documents expirent bientôt
- Aucun message si tout est à jour

Les admins peuvent vérifier l'historique dans **Administration Système → Historique**.
