# 🚀 PHASE 1 - GUIDE DE MIGRATION COMPLET

## 📋 Vue d'ensemble

Cette Phase 1 corrige **3 failles critiques** identifiées dans l'analyse :

1. ✅ **Consolidation colonnes techniques** → Cohérence des données
2. ✅ **Recalcul automatique maintenance** → Synchronisation temps réel
3. ✅ **Webhook database → Bot** → Communication bidirectionnelle

---

## 🎯 MIGRATION 1 : Consolidation Colonnes Techniques

### Fichier
`supabase/migrations/20260206200000_consolidate_vehicle_columns.sql`

### Objectif
Fusionner les colonnes dupliquées pour garantir cohérence des données.

### Colonnes consolidées

| Avant (multiples colonnes) | Après (colonne unique) | Type |
|----------------------------|------------------------|------|
| `frontTireSize`, `dimension_pneu_avant` | `front_tire_size` | TEXT |
| `rearTireSize`, `dimension_pneu_arriere` | `rear_tire_size` | TEXT |
| `engineOilType`, `engine_oil_type`, `oil_type` | `engine_oil_type` | TEXT |
| `engineOilCapacity`, `engine_oil_capacity` | `engine_oil_capacity` | TEXT |
| `coolantType`, `coolant_type` | `coolant_type` | TEXT |
| `kmActuel`, `km_actuel` | `km_actuel` | INTEGER |

### Stratégie de migration

**Approche progressive** (pas de suppression immédiate) :

1. **Créer nouvelles colonnes** standardisées si nécessaire
2. **Migrer données** avec priorité (colonne la plus complète)
3. **Créer triggers de synchronisation** bidirectionnelle
4. **Créer vue de compatibilité** pour ancien code
5. **Tester pendant 1 semaine**
6. **Supprimer anciennes colonnes** (migration future)

### Triggers créés

- `trigger_sync_front_tire_size` : Synchronise `front_tire_size` ↔ `frontTireSize` ↔ `dimension_pneu_avant`
- `trigger_sync_rear_tire_size` : Synchronise `rear_tire_size` ↔ `rearTireSize` ↔ `dimension_pneu_arriere`
- `trigger_sync_engine_oil_type` : Synchronise `engine_oil_type` ↔ `engineOilType` ↔ `oil_type`
- `trigger_sync_km_actuel` : Synchronise `km_actuel` ↔ `kmActuel`

**Avantage** : Écriture dans n'importe quelle colonne → Synchronisation automatique

### Vue de compatibilité

```sql
CREATE VIEW vehicles_compat AS
SELECT 
  *,
  front_tire_size AS "frontTireSize",
  rear_tire_size AS "rearTireSize",
  engine_oil_type AS "engineOilType",
  engine_oil_capacity AS "engineOilCapacity",
  coolant_type AS "coolantType",
  km_actuel AS "kmActuel"
FROM vehicles;
```

**Utilisation** : Ancien code peut continuer à utiliser camelCase via la vue.

---

## 🔧 MIGRATION 2 : Recalcul Automatique Maintenance

### Fichier
`supabase/migrations/20260206200100_auto_calculate_maintenance.sql`

### Objectif
Calculer automatiquement les prochaines échéances de maintenance dès qu'un kilométrage ou intervalle est modifié.

### Nouvelles colonnes créées

- `prochaine_revision_km` (INTEGER)
- `prochaine_distribution_km` (INTEGER)
- `prochaine_courroie_km` (INTEGER)
- `prochaine_vidange_km` (déjà existante)

### Fonction de calcul

```sql
CREATE FUNCTION calculate_next_maintenance()
```

**Déclencheurs** :
- Modification de `km_actuel`
- Modification de `derniere_vidange_km`, `derniere_revision_km`, etc.
- Modification de `intervalle_vidange_km`, `intervalle_revision_km`, etc.

**Logique** :
```
prochaine_vidange_km = derniere_vidange_km + intervalle_vidange_km

Si derniere_vidange_km = 0 (pas encore fait) :
  prochaine_vidange_km = km_actuel + intervalle_vidange_km
```

### Vue d'alertes créée

```sql
CREATE VIEW vehicles_maintenance_alerts
```

**Colonnes** :
- `vidange_status` : 'OVERDUE' | 'WARNING' | 'OK'
- `vidange_km_restants` : Kilométrage avant échéance
- `revision_status`, `distribution_status`, `courroie_status`

**Seuils d'alerte** :
- Vidange : WARNING à -1000 km, OVERDUE à 0 km
- Révision : WARNING à -2000 km, OVERDUE à 0 km
- Distribution : WARNING à -5000 km, OVERDUE à 0 km
- Courroie : WARNING à -3000 km, OVERDUE à 0 km

### Fonction helper

```sql
SELECT * FROM get_maintenance_alerts('organization-uuid');
```

**Retourne** : Liste des véhicules nécessitant une maintenance avec :
- Type d'alerte (VIDANGE, RÉVISION, etc.)
- Sévérité (OVERDUE, WARNING)
- Kilométrage restant
- Message formaté

---

## 📡 MIGRATION 3 : Webhook Synchronisation Temps Réel

### Fichier
`supabase/migrations/20260206200200_realtime_webhook_sync.sql`

### Objectif
Notifier le Bot Telegram en temps réel des modifications vehicles pour synchronisation Mini App ↔ Bot.

### Architecture

```
Mini App (Cloudflare Pages)
    ↓ Modifie véhicule
Database (vehicles table)
    ↓ Trigger notify_vehicle_change()
    ↓ HTTP POST
Edge Function telegram-webhook
    ↓ Log événement
    ↓ (Phase 2 : Envoyer notification Telegram)
```

### Fonction webhook

```sql
CREATE FUNCTION notify_vehicle_change()
```

**Événements notifiés** :
- INSERT : Nouveau véhicule créé
- UPDATE : Modification de champs importants

**Champs surveillés** :
- `km_actuel` (kilométrage)
- `front_tire_size`, `rear_tire_size` (pneus)
- `engine_oil_type`, `coolant_type` (fluides)
- `statut` (disponibilité)
- `prochaine_vidange_km` (maintenance)

### Table de log

```sql
CREATE TABLE webhook_logs
```

**Colonnes** :
- `event_type` : INSERT | UPDATE
- `entity_type` : 'vehicle'
- `entity_id` : UUID du véhicule
- `payload` : Données envoyées (JSONB)
- `response_status` : Code HTTP de réponse
- `error` : Message d'erreur si échec

### Vues de monitoring

```sql
-- 100 derniers webhooks
SELECT * FROM recent_webhook_logs;

-- Erreurs uniquement
SELECT * FROM webhook_errors;
```

### Configuration requise

**Étape 1** : Configurer les settings Supabase

```sql
SELECT configure_webhook_settings(
  'https://pqfatdcrzmvqlolnmxkb.supabase.co',
  'YOUR_SERVICE_ROLE_KEY'
);
```

**Étape 2** : Tester le webhook

```sql
SELECT test_webhook_notification('vehicle-uuid-here');
```

### Handler Bot Telegram

Le Bot a été mis à jour pour gérer les events webhook :

```typescript
// supabase/functions/telegram-webhook/index.ts

if (update.event === "vehicle_updated") {
  console.log("📡 Database webhook received:", update);
  
  // Log l'événement
  const vehicleId = update.vehicle_id;
  const changes = update.changes || {};
  
  // TODO Phase 2 : Envoyer notification Telegram aux admins
  
  return { ok: true, processed: true };
}
```

---

## 🚀 PROCÉDURE D'EXÉCUTION

### Étape 1 : Exécuter les migrations dans Supabase

**Dashboard Supabase** → **SQL Editor** → **New Query**

```sql
-- Migration 1 : Consolidation colonnes
-- Copier-coller le contenu de 20260206200000_consolidate_vehicle_columns.sql
-- Cliquer "Run"

-- Migration 2 : Recalcul automatique
-- Copier-coller le contenu de 20260206200100_auto_calculate_maintenance.sql
-- Cliquer "Run"

-- Migration 3 : Webhook temps réel
-- Copier-coller le contenu de 20260206200200_realtime_webhook_sync.sql
-- Cliquer "Run"
```

### Étape 2 : Configurer le webhook

```sql
SELECT configure_webhook_settings(
  'https://pqfatdcrzmvqlolnmxkb.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' -- TON SERVICE ROLE KEY
);
```

### Étape 3 : Vérifier les résultats

```sql
-- Vérifier consolidation colonnes
SELECT 
  immatriculation,
  front_tire_size,
  rear_tire_size,
  engine_oil_type,
  km_actuel
FROM vehicles
LIMIT 5;

-- Vérifier calcul maintenance
SELECT 
  immatriculation,
  km_actuel,
  prochaine_vidange_km,
  prochaine_revision_km
FROM vehicles
WHERE prochaine_vidange_km IS NOT NULL
LIMIT 5;

-- Vérifier alertes
SELECT * FROM get_maintenance_alerts('ton-organization-uuid');

-- Vérifier webhook
SELECT * FROM recent_webhook_logs LIMIT 10;
```

### Étape 4 : Tester le webhook

```sql
-- Choisir un véhicule
SELECT id, immatriculation FROM vehicles LIMIT 1;

-- Tester le webhook
SELECT test_webhook_notification('vehicle-uuid-ici');

-- Vérifier le log
SELECT * FROM recent_webhook_logs ORDER BY created_at DESC LIMIT 1;
```

---

## ✅ CHECKLIST POST-MIGRATION

### Cohérence DB
- [ ] Colonnes techniques consolidées (front_tire_size, rear_tire_size, etc.)
- [ ] Triggers de synchronisation actifs
- [ ] Vue vehicles_compat créée

### Calcul automatique
- [ ] Colonnes prochaine_*_km créées
- [ ] Trigger calculate_next_maintenance actif
- [ ] Vue vehicles_maintenance_alerts créée
- [ ] Fonction get_maintenance_alerts() testée

### Webhook temps réel
- [ ] Extension http activée
- [ ] Table webhook_logs créée
- [ ] Trigger notify_vehicle_change actif
- [ ] Settings webhook configurés
- [ ] Bot Telegram redéployé avec handler

### Tests fonctionnels
- [ ] Modifier km_actuel dans Mini App → prochaine_vidange_km recalculé
- [ ] Modifier front_tire_size dans Dashboard → Synchronisé dans Bot
- [ ] Webhook envoyé et loggé dans webhook_logs
- [ ] Alertes maintenance visibles dans get_maintenance_alerts()

---

## 🔍 MONITORING & DEBUGGING

### Vérifier triggers actifs

```sql
SELECT 
  trigger_name, 
  event_manipulation, 
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'vehicles'
ORDER BY trigger_name;
```

### Vérifier colonnes créées

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'vehicles'
  AND column_name IN (
    'front_tire_size', 'rear_tire_size', 
    'prochaine_vidange_km', 'prochaine_revision_km'
  );
```

### Logs webhook en temps réel

```sql
-- Activer écoute des logs
LISTEN webhook_notifications;

-- Dans un autre terminal, modifier un véhicule
UPDATE vehicles SET km_actuel = km_actuel + 100 WHERE id = 'uuid';

-- Vérifier le webhook log
SELECT * FROM recent_webhook_logs ORDER BY created_at DESC LIMIT 1;
```

### Erreurs webhook

```sql
SELECT 
  created_at,
  entity_id,
  payload->>'immatriculation' AS immat,
  error
FROM webhook_errors
ORDER BY created_at DESC
LIMIT 10;
```

---

## 🎯 PROCHAINES ÉTAPES (Phase 2)

Une fois la Phase 1 validée et testée :

1. **Assistant Prédictif Maintenance**
   - Calcul intelligent des prochaines interventions
   - Notifications Telegram proactives
   - Timeline des maintenances à prévoir

2. **Tableau de Bord Rentabilité (TCO)**
   - Coût total de possession par véhicule
   - Coût par km
   - ROI pour taxis

3. **Système d'Alertes Intelligentes Multi-Canal**
   - Règles métier automatiques
   - Notifications Telegram + Email + Dashboard
   - Détection d'anomalies

---

## 📞 SUPPORT

En cas de problème :

1. **Vérifier les logs Supabase** : Dashboard → Logs
2. **Vérifier les logs Bot** : Dashboard → Edge Functions → telegram-webhook → Logs
3. **Consulter webhook_errors** : `SELECT * FROM webhook_errors;`
4. **Tester manuellement** : `SELECT test_webhook_notification('vehicle-uuid');`

---

## 🎉 RÉSUMÉ

**Phase 1 = Base saine et synchronisée**

✅ Colonnes techniques consolidées → Plus de désynchronisation  
✅ Calcul automatique maintenance → Prévisions toujours à jour  
✅ Webhook temps réel → Mini App ↔ Bot synchronisés  

**Résultat** : Infrastructure robuste prête pour les fonctionnalités avancées (Phase 2).

---

**Date de création** : 6 février 2026  
**Version** : 1.0  
**Auteur** : Cascade (Senior Software Engineer & Lead Product)
