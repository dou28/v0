# 🚀 PHASE 3 - IA GRATUITE AUTO-ADAPTATIVE

## 📋 Vue d'ensemble

Cette Phase 3 transforme le Bot en **IA auto-apprenante 100% gratuite** avec :

1. ✅ **Groq Llama 3.3 70B** → IA ultra-rapide et gratuite (remplace OpenAI)
2. ✅ **Mémoire utilisateur** → Préférences et habitudes stockées en DB
3. ✅ **Auto-amélioration** → Apprend des erreurs et feedback
4. ✅ **Adaptation contextuelle** → Répond différemment selon profil (admin vs chauffeur)
5. ✅ **Historique conversations** → Contexte long-terme

---

## 🎯 FICHIERS CRÉÉS/MODIFIÉS

### 1. Migration SQL : `20260206200300_ai_memory_system.sql`

Crée 3 tables :

#### `user_preferences`
Stocke les préférences par utilisateur :
- `user_role` : admin | chauffeur | gestionnaire
- `response_style` : très_court | concis | détaillé | technique
- `use_emojis` : true/false
- `is_technical_user` : Comprend le jargon technique
- `needs_simple_explanations` : Besoin d'explications simples
- `frequent_vehicles` : Véhicules souvent consultés (JSONB)
- `frequent_queries` : Types de questions fréquentes (JSONB)

#### `bot_improvements`
Historique des erreurs et corrections :
- `feedback_type` : error | correction | preference | praise
- `user_message` : Ce que l'utilisateur a dit
- `bot_response` : Ce que le bot a répondu
- `user_feedback` : Feedback de l'utilisateur
- `correction_applied` : Comment on a corrigé
- `severity` : low | medium | high | critical

#### `conversation_history`
Historique des conversations (90 jours) :
- `user_message` : Question utilisateur
- `bot_response` : Réponse bot
- `intent_detected` : maintenance_check | vehicle_info | general
- `vehicles_mentioned` : IDs des véhicules (JSONB)
- `was_helpful` : Feedback utilisateur
- `response_time_ms` : Temps de réponse IA

### 2. Module IA : `ai-brain-groq.ts`

Remplace `ai-brain.ts` avec :
- **Groq API** (gratuit) au lieu d'OpenAI
- **System Prompt adaptatif** selon profil utilisateur
- **Contexte enrichi** (préférences + erreurs + historique)
- **Enregistrement automatique** conversations et feedback

### 3. Bot Telegram : `index.ts` (mis à jour)

Intégration complète :
- Import `ai-brain-groq.ts`
- Récupération préférences utilisateur avant chaque réponse
- Récupération erreurs récentes (pour éviter répétition)
- Récupération contexte conversation (24h)
- Passage contexte enrichi à l'IA

### 4. Migration Webhook : `20260206200200_realtime_webhook_sync.sql` (corrigé)

Fix erreur permission :
- Table `webhook_settings` au lieu de `ALTER DATABASE`
- Fonction `configure_webhook_settings` mise à jour

---

## 🧠 SYSTÈME AUTO-ADAPTATIF

### Adaptation selon profil

#### Admin (toi)
```
Prompt IA :
- Analyses de coûts et rentabilité
- Alertes maintenance critiques avec impact financier
- Statistiques de flotte et tendances
- Recommandations stratégiques
- Prévisions budgétaires

Exemple réponse :
"⚠️ 3 véhicules en maintenance critique :
• Peugeot 508 : Révision -500 km → Coût estimé 350€
• Renault Trafic : Distribution -2000 km → Coût estimé 800€
💰 Budget maintenance prévu ce mois : 1150€"
```

#### Chauffeur
```
Prompt IA :
- Informations techniques simples
- Instructions claires
- Rappels d'échéances
- Conseils d'utilisation

Exemple réponse :
"🚗 Volkswagen Passat
🛞 Pneus : 225/55 R16 (avant et arrière)
🛢️ Huile : 5W30 Synthétique
📍 Prochaine vidange dans 2000 km"
```

### Adaptation selon style

#### Très court
```
"Passat : Pneus 225/55 R16, Huile 5W30"
```

#### Concis (défaut)
```
"🚗 Passat (AB-123-CD)
🛞 Pneus : 225/55 R16
🛢️ Huile : 5W30 Synthétique"
```

#### Détaillé
```
"🚗 Volkswagen Passat (AB-123-CD)

Pneus :
• Avant : 225/55 R16 (pression recommandée 2.2 bars)
• Arrière : 225/55 R16 (pression recommandée 2.2 bars)

Huile moteur :
• Type : 5W30 Synthétique (norme ACEA C3)
• Capacité : 5L
• Prochaine vidange : 12500 km (dans 2000 km)"
```

#### Technique
```
"🚗 Volkswagen Passat 2.0 TDI (AB-123-CD)

Pneumatiques :
• Train avant : 225/55 R16 97W XL
• Train arrière : 225/55 R16 97W XL
• Pression à froid : 2.2 bars AV / 2.2 bars AR

Lubrification :
• Huile : 5W30 C3 (ACEA C3, API SN)
• Capacité carter : 5.0L
• Intervalle vidange : 15000 km
• Prochaine échéance : 12500 km (reste 2000 km)"
```

---

## 🔄 SYSTÈME D'AUTO-AMÉLIORATION

### Détection feedback

L'IA détecte automatiquement :

#### Feedback positif
```
Utilisateur : "Parfait, merci !"
→ Type : praise
→ Action : Aucune correction nécessaire
```

#### Feedback négatif
```
Utilisateur : "Tu te trompes, c'est pas ça"
→ Type : error
→ Action : Enregistre dans bot_improvements
→ Contexte ajouté aux prochaines réponses
```

#### Correction
```
Utilisateur : "C'est mieux comme ça"
→ Type : correction
→ Action : Met à jour préférences utilisateur
```

### Apprentissage continu

```sql
-- L'IA consulte les erreurs récentes avant chaque réponse
SELECT * FROM get_recent_errors('telegram_id', 3);

-- Contexte ajouté au prompt :
"⚠️ ERREURS À NE PAS REPRODUIRE
- Question: 'Quels pneus pour la Passat ?'
  Mauvaise réponse: '205/55 R16'
  Correction: 'Les pneus sont 225/55 R16, pas 205'"
```

### Auto-détection profil technique

Trigger automatique :
```sql
-- Si l'utilisateur utilise des mots techniques
['pression', 'couple', 'cylindrée', 'injection', 'turbo', 'FAP', 'EGR']

-- Alors :
UPDATE user_preferences
SET is_technical_user = true,
    needs_simple_explanations = false
```

---

## 🚀 CONFIGURATION & DÉPLOIEMENT

### Étape 1 : Exécuter les migrations SQL

**Dashboard Supabase** → **SQL Editor**

```sql
-- Migration 1 : Consolidation colonnes (corrigée)
-- Copier-coller 20260206200000_consolidate_vehicle_columns.sql

-- Migration 2 : Calcul automatique maintenance
-- Copier-coller 20260206200100_auto_calculate_maintenance.sql

-- Migration 3 : Webhook temps réel (corrigée)
-- Copier-coller 20260206200200_realtime_webhook_sync.sql

-- Migration 4 : Système mémoire IA
-- Copier-coller 20260206200300_ai_memory_system.sql
```

### Étape 2 : Configurer webhook

```sql
SELECT configure_webhook_settings(
  'https://pqfatdcrzmvqlolnmxkb.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBxZmF0ZGNyem12cWxvbG5teGtiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzM3MzY5NywiZXhwIjoyMDgyOTQ5Njk3fQ.ozJ3BGXHHn-Wuj9FomdF6vVdg08zytn3F03qWTsXS-8'
);
```

### Étape 3 : Obtenir clé Groq (GRATUIT)

1. Va sur **https://console.groq.com/**
2. Crée un compte (gratuit)
3. Va dans **API Keys**
4. Crée une nouvelle clé
5. Copie la clé : `gsk_...`

**Limites gratuites Groq :**
- 30 requêtes/minute
- 6000 tokens/minute
- Illimité par jour
- **Parfait pour ton usage !**

### Étape 4 : Ajouter clé Groq dans Supabase

**Dashboard Supabase** → **Settings** → **Edge Functions** → **Secrets**

```
GROQ_API_KEY=gsk_...
```

### Étape 5 : Redéployer Edge Function

```bash
cd "e:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"

supabase functions deploy telegram-webhook --no-verify-jwt --use-api
```

### Étape 6 : Initialiser ton profil admin

```sql
-- Configurer ton profil comme admin
SELECT update_user_preferences(
  'TON_TELEGRAM_ID', -- Remplace par ton ID Telegram
  'admin', -- Rôle
  'détaillé', -- Style de réponse
  true, -- Emojis
  true, -- Utilisateur technique
  false -- Pas besoin d'explications simples
);
```

---

## 💬 EXEMPLES D'UTILISATION

### Exemple 1 : Première question (profil par défaut)

```
👤 Utilisateur : "Quels pneus pour la Passat ?"

🤖 Bot (style concis, chauffeur) :
"🚗 Volkswagen Passat (AB-123-CD)
🛞 Pneus AV : 225/55 R16
🛞 Pneus AR : 225/55 R16"
```

### Exemple 2 : Après détection profil technique

```
👤 Utilisateur : "Quelle pression de turbo pour le Trafic ?"

🤖 Bot (détecte vocabulaire technique) :
→ Met à jour : is_technical_user = true

"🚗 Renault Trafic 2.0 dCi
🔧 Pression turbo : 1.8 bars (nominal)
⚙️ Capteur MAP : 0-2.5 bars
📊 Pression boost max : 2.2 bars"
```

### Exemple 3 : Admin demande analyse coûts

```
👤 Admin : "Combien coûte la maintenance ce mois ?"

🤖 Bot (profil admin détecté) :
"📊 Analyse Maintenance Février 2026

🔴 Urgent (3 véhicules) :
• Peugeot 508 : Révision -500 km → 350€
• Renault Trafic : Distribution -2000 km → 800€
• Citroën Berlingo : Vidange -200 km → 120€

🟡 À prévoir (2 véhicules) :
• VW Passat : Révision dans 1500 km → 300€
• Peugeot 308 : Vidange dans 800 km → 100€

💰 Budget total : 1670€
📈 +15% vs mois dernier
💡 Recommandation : Planifier révisions groupées pour réduire coûts"
```

### Exemple 4 : Feedback et apprentissage

```
👤 Utilisateur : "Quels pneus pour la Passat ?"
🤖 Bot : "🛞 Pneus : 205/55 R16"

👤 Utilisateur : "Tu te trompes, c'est 225/55 R16"
🤖 Bot : "✅ Merci pour la correction ! J'ai enregistré :
Les pneus de la Passat sont 225/55 R16 (et non 205/55 R16).
Je ne ferai plus cette erreur."

→ Enregistré dans bot_improvements
→ Prochaine fois, l'IA consultera cet historique
```

---

## 📊 MONITORING & ANALYTICS

### Vérifier préférences utilisateur

```sql
SELECT * FROM user_preferences WHERE telegram_id = 'TON_ID';
```

### Vérifier erreurs récentes

```sql
SELECT * FROM bot_improvements 
WHERE is_resolved = false 
ORDER BY created_at DESC 
LIMIT 10;
```

### Vérifier historique conversations

```sql
SELECT 
  user_message,
  bot_response,
  intent_detected,
  response_time_ms,
  created_at
FROM conversation_history
WHERE telegram_id = 'TON_ID'
ORDER BY created_at DESC
LIMIT 10;
```

### Statistiques d'utilisation

```sql
SELECT 
  up.telegram_id,
  up.user_role,
  up.total_queries,
  up.last_query_at,
  COUNT(ch.id) as conversations_24h
FROM user_preferences up
LEFT JOIN conversation_history ch 
  ON ch.telegram_id = up.telegram_id 
  AND ch.created_at > NOW() - INTERVAL '24 hours'
GROUP BY up.telegram_id, up.user_role, up.total_queries, up.last_query_at
ORDER BY up.total_queries DESC;
```

---

## 🎯 COMMANDES UTILISATEUR

### Changer style de réponse

```
👤 : "Réponds plus court"
🤖 : "✅ Style mis à jour : très_court"
→ UPDATE user_preferences SET response_style = 'très_court'

👤 : "Sois plus détaillé"
🤖 : "✅ Style mis à jour : détaillé"
→ UPDATE user_preferences SET response_style = 'détaillé'
```

### Désactiver emojis

```
👤 : "Pas d'emojis"
🤖 : "Emojis désactivés. Réponses en texte pur uniquement."
→ UPDATE user_preferences SET use_emojis = false
```

---

## ✅ AVANTAGES GROQ vs OpenAI

| Critère | OpenAI GPT-4o-mini | Groq Llama 3.3 70B |
|---------|-------------------|-------------------|
| **Coût** | $0.15/1M tokens | **GRATUIT** |
| **Vitesse** | ~2-3 secondes | **~500ms** |
| **Limite gratuite** | Aucune | 30 req/min |
| **Qualité** | Excellent | Très bon |
| **Contexte** | 128K tokens | 8K tokens |

**Verdict** : Groq est parfait pour ton usage (questions courtes, réponses rapides).

---

## 🚀 RÉSULTAT FINAL

**Phase 1 + Phase 2 + Phase 3 = Bot IA Autonome Complet**

✅ Base de données cohérente (colonnes consolidées)  
✅ Calcul automatique maintenance (triggers)  
✅ Synchronisation temps réel (webhook)  
✅ **IA gratuite ultra-rapide (Groq Llama 3.3 70B)**  
✅ **Mémoire utilisateur (préférences + habitudes)**  
✅ **Auto-amélioration (apprend des erreurs)**  
✅ **Adaptation contextuelle (admin vs chauffeur)**  
✅ **Historique conversations (contexte long-terme)**  

**Le Bot est maintenant un vrai Gestionnaire de Flotte Intelligent et Adaptatif !** 🎯

---

## 📞 SUPPORT

**Erreur** : `⚠️ IA temporairement indisponible`  
**Solution** : Ajouter `GROQ_API_KEY` dans Supabase Secrets

**Erreur** : `permission denied to set parameter`  
**Solution** : Utilise la table `webhook_settings` (déjà corrigé)

**Erreur** : Réponses pas adaptées  
**Solution** : Initialise ton profil avec `update_user_preferences`

---

**Date de création** : 6 février 2026  
**Version** : 1.0  
**Auteur** : Cascade (Senior Software Engineer & Lead Product)
