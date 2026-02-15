# 🧠 PHASE 2 - CERVEAU IA AUTONOME

## 📋 Vue d'ensemble

Cette Phase 2 intègre **GPT-4o-mini** dans le Bot Telegram pour traitement intelligent du texte libre.

### Capacités IA

1. ✅ **Traitement texte libre** → Questions naturelles acceptées
2. ✅ **Auto-correction plaques** → Devine les véhicules malgré fautes de frappe
3. ✅ **Intelligence contextuelle** → Accès aux données maintenance et specs techniques
4. ✅ **Personnalité expert** → Gestionnaire de Flotte professionnel et concis
5. ✅ **Actions automatiques** → Affiche véhicules, alertes, grilles selon contexte

---

## 🎯 FICHIERS CRÉÉS

### 1. `supabase/functions/telegram-webhook/ai-brain.ts`

Module IA autonome avec :
- **System Prompt** : Contexte métier complet
- **processWithAI()** : Appel OpenAI GPT-4o-mini
- **findVehicleByFuzzyPlate()** : Recherche floue de véhicules
- **detectIntent()** : Détection d'intention (maintenance, info véhicule, général)

### 2. `supabase/functions/telegram-webhook/index.ts` (mis à jour)

Bot Telegram avec intégration IA :
- Import module `ai-brain.ts`
- Handler texte libre → Appel IA
- Récupération contexte (véhicules, alertes)
- Exécution actions suggérées par IA

---

## 🧠 SYSTEM PROMPT - Contexte Métier

L'IA connaît :

### Colonnes techniques (après consolidation Phase 1)
```
- front_tire_size : Dimension pneus avant (ex: "225/55 R16")
- rear_tire_size : Dimension pneus arrière
- engine_oil_type : Type d'huile moteur (ex: "5W30 Synthétique")
- engine_oil_capacity : Capacité huile (ex: "5L")
- coolant_type : Liquide de refroidissement
- km_actuel : Kilométrage actuel
- prochaine_vidange_km : Calculé automatiquement (Phase 1)
- prochaine_revision_km : Calculé automatiquement
- prochaine_distribution_km : Calculé automatiquement
- prochaine_courroie_km : Calculé automatiquement
```

### Statuts de maintenance
```
- OVERDUE : Maintenance en retard (🔴 critique)
- WARNING : Maintenance à prévoir bientôt (🟡 attention)
- OK : Aucune maintenance urgente (✅)
```

### Personnalité
```
- Rôle : Gestionnaire de Flotte Automobile expert
- Ton : Professionnel, concis, orienté action
- Format : HTML (bold, italic) + emojis
- Proactivité : Mentionne alertes OVERDUE même si non demandé
```

---

## 💬 EXEMPLES D'UTILISATION

### Exemple 1 : Question technique

**Utilisateur** : "Quels pneus pour la Passat ?"

**IA répond** :
```
🚗 Volkswagen Passat (AB-123-CD)
🛞 Pneus AV : 225/55 R16
🛞 Pneus AR : 225/55 R16
```

**Action** : `show_vehicle` → Affiche fiche technique complète

---

### Exemple 2 : Alertes maintenance

**Utilisateur** : "Qui doit faire sa révision ?"

**IA répond** :
```
⚠️ 2 véhicules nécessitent une révision :

🔴 Peugeot 508 (EF-456-GH)
📍 Révision en retard de 500 km

🟡 Renault Trafic (IJ-789-KL)
📍 Révision dans 800 km
```

**Action** : `show_alerts` → Affiche détails alertes

---

### Exemple 3 : Auto-correction plaque

**Utilisateur** : "Quelle huile pour la passo ?" *(faute de frappe)*

**IA répond** :
```
🚗 Volkswagen Passat (AB-123-CD)
🛢️ Huile : 5W30 Synthétique
💧 Capacité : 5L
```

**Recherche floue** :
- Normalise : "passo" → "passo"
- Cherche dans marques/modèles : "Passat" trouvé ✅
- Affiche infos correctes

---

### Exemple 4 : Question générale

**Utilisateur** : "Combien de véhicules en maintenance ?"

**IA répond** :
```
📊 État de la flotte :
• 3 véhicules nécessitent une maintenance
• 2 en retard (🔴 URGENT)
• 1 à prévoir bientôt (🟡)

Voulez-vous voir les détails ?
```

**Action** : `show_alerts` si l'utilisateur confirme

---

## 🔧 ARCHITECTURE TECHNIQUE

### Flux de traitement

```
1. Utilisateur envoie texte libre
   ↓
2. Bot détecte que ce n'est pas un bouton connu
   ↓
3. Récupère contexte :
   - Véhicules de l'organisation
   - Alertes maintenance (get_maintenance_alerts)
   ↓
4. Détecte intention (maintenance_check, vehicle_info, general)
   ↓
5. Appelle OpenAI GPT-4o-mini avec :
   - System Prompt (contexte métier)
   - User Context (véhicules + alertes + question)
   ↓
6. IA retourne JSON :
   {
     "message": "Réponse formatée HTML",
     "action": "show_vehicle" | "show_alerts" | "show_grid" | "none",
     "vehicleId": "uuid-si-applicable"
   }
   ↓
7. Bot envoie message + exécute action
```

### Détection d'intention

```typescript
detectIntent(message: string) {
  // Patterns maintenance
  ['révision', 'vidange', 'maintenance', 'entretien', 'qui doit', 'en retard']
  → type: 'maintenance_check', confidence: 0.9

  // Patterns info véhicule
  ['pneu', 'huile', 'liquide', 'km', 'quel', 'quelle', 'combien']
  → type: 'vehicle_info', confidence: 0.8

  // Patterns généraux
  ['bonjour', 'salut', 'aide', 'help', 'comment']
  → type: 'general', confidence: 0.7
}
```

### Recherche floue de véhicule

```typescript
findVehicleByFuzzyPlate(query: string, vehicles: any[]) {
  // 1. Normalisation
  query = query.toLowerCase().replace(/[^a-z0-9]/g, '')
  
  // 2. Recherche exacte plaque
  if (found) return found;
  
  // 3. Recherche marque/modèle
  if (marque.includes(query) || modele.includes(query)) return found;
  
  // 4. Recherche floue (contient)
  if (plate.includes(query) || query.includes(plate)) return found;
  
  return null;
}
```

---

## 🚀 CONFIGURATION REQUISE

### Étape 1 : Ajouter clé OpenAI dans Supabase

**Dashboard Supabase** → **Settings** → **Edge Functions** → **Secrets**

```bash
OPENAI_API_KEY=sk-proj-...
```

### Étape 2 : Redéployer Edge Function

```bash
cd supabase/functions/telegram-webhook
supabase functions deploy telegram-webhook --no-verify-jwt
```

### Étape 3 : Tester l'IA

Dans Telegram, envoie :
```
"Quels pneus pour la Passat ?"
"Qui doit faire sa révision ?"
"Quelle huile pour la 308 ?"
```

---

## 📊 MONITORING & DEBUGGING

### Logs Edge Function

**Dashboard Supabase** → **Edge Functions** → **telegram-webhook** → **Logs**

Recherche :
```
🧠 Texte libre détecté
🎯 Intention détectée
🧠 AI Response
```

### Logs OpenAI

Console logs affichent :
```typescript
console.log("🧠 Texte libre détecté, appel IA:", text);
console.log("🎯 Intention détectée:", intent);
console.log("🧠 AI Response:", aiMessage);
```

### Erreurs courantes

**Erreur** : `⚠️ IA temporairement indisponible`
**Cause** : `OPENAI_API_KEY` manquante
**Solution** : Ajouter la clé dans Supabase Secrets

**Erreur** : `⚠️ Erreur de traitement`
**Cause** : Timeout OpenAI ou JSON invalide
**Solution** : Vérifier logs Edge Function

**Erreur** : `⚠️ Veuillez d'abord sélectionner une organisation`
**Cause** : Session utilisateur expirée
**Solution** : Cliquer "🔗 Changer Org"

---

## 🎯 ACTIONS IA DISPONIBLES

### `show_vehicle`
Affiche fiche technique complète du véhicule :
```
🧾 Fiche Technique
🪪 Plaque : AB-123-CD
🏷️ Marque : Volkswagen
📌 Modèle : Passat
🛢️ Huile : 5W30 Synthétique
💧 Liquide : G12++
🛞 Pneu AV : 225/55 R16
🛞 Pneu AR : 225/55 R16
```

### `show_alerts`
Affiche alertes maintenance détaillées :
```
⚠️ Alertes Maintenance

🔴 Peugeot 508 (EF-456-GH)
   Révision en retard de 500 km

🟡 Renault Trafic (IJ-789-KL)
   Révision dans 800 km
```

### `show_grid`
Affiche grille de sélection véhicules (boutons cliquables)

### `none`
Aucune action, juste le message de l'IA

---

## 🔍 EXEMPLES DE QUESTIONS SUPPORTÉES

### Questions techniques
```
"Quels pneus pour la Passat ?"
"Quelle huile pour la 308 ?"
"Combien de litres d'huile dans le Trafic ?"
"Quel liquide de refroidissement pour la 508 ?"
```

### Questions maintenance
```
"Qui doit faire sa révision ?"
"Quels véhicules sont en retard ?"
"Prochaine vidange pour la Passat ?"
"Maintenance à prévoir ce mois ?"
```

### Questions générales
```
"Combien de véhicules dans la flotte ?"
"Quel est le kilométrage de la 308 ?"
"Liste des véhicules disponibles"
```

### Avec fautes de frappe
```
"Quelle huile pour la passo ?" → Passat
"Pneus de la 30huit ?" → 308
"Révision du trafik ?" → Trafic
```

---

## ✅ CHECKLIST POST-DÉPLOIEMENT

### Configuration
- [ ] `OPENAI_API_KEY` ajoutée dans Supabase Secrets
- [ ] Edge Function redéployée avec `ai-brain.ts`
- [ ] Migrations Phase 1 exécutées (colonnes consolidées)
- [ ] Fonction `get_maintenance_alerts()` créée

### Tests fonctionnels
- [ ] Question technique → Réponse correcte avec specs
- [ ] Question maintenance → Alertes affichées
- [ ] Faute de frappe plaque → Auto-correction fonctionne
- [ ] Action `show_vehicle` → Fiche technique affichée
- [ ] Action `show_alerts` → Alertes détaillées affichées

### Monitoring
- [ ] Logs Edge Function accessibles
- [ ] Logs OpenAI visibles dans console
- [ ] Erreurs IA loggées correctement

---

## 🎁 BONUS : Personnalisation IA

### Modifier le ton de l'IA

Édite `ai-brain.ts` ligne 30 :
```typescript
## TON RÔLE
- Répondre aux questions techniques sur les véhicules
- Alerter proactivement sur les maintenances en retard
- Être concis, professionnel et orienté action
- [AJOUTE TON STYLE ICI]
```

### Ajouter des règles métier

Édite `ai-brain.ts` ligne 90 :
```typescript
## RÈGLES IMPORTANTES
1. Auto-correction plaques
2. Concision
3. Proactivité
4. Format Telegram
5. Données manquantes
6. [AJOUTE TES RÈGLES ICI]
```

### Changer le modèle IA

Édite `ai-brain.ts` ligne 115 :
```typescript
model: "gpt-4o-mini", // Ou "gpt-4o", "gpt-4-turbo"
```

---

## 🚀 PROCHAINES ÉTAPES (Phase 3)

Une fois la Phase 2 validée et testée :

1. **Notifications Telegram proactives**
   - Alertes automatiques maintenance en retard
   - Résumé quotidien de la flotte
   - Notifications kilométrage anormal

2. **Intégration Google Sheets**
   - Synchronisation historique interventions
   - Export automatique rapports

3. **Tableau de Bord Rentabilité (TCO)**
   - Coût total de possession par véhicule
   - ROI pour taxis
   - Prévisions budgétaires

---

## 📞 SUPPORT

En cas de problème :

1. **Vérifier clé OpenAI** : Dashboard Supabase → Secrets
2. **Vérifier logs** : Edge Functions → telegram-webhook → Logs
3. **Tester manuellement** : Envoyer question simple dans Telegram
4. **Vérifier contexte** : Logs doivent afficher véhicules et alertes

---

## 🎉 RÉSUMÉ

**Phase 2 = Bot Telegram Intelligent**

✅ Traitement texte libre avec GPT-4o-mini  
✅ Auto-correction plaques d'immatriculation  
✅ Intelligence contextuelle (maintenance + specs)  
✅ Actions automatiques (véhicules, alertes, grilles)  
✅ Personnalité expert Gestionnaire de Flotte  

**Résultat** : Bot conversationnel qui comprend les questions naturelles et répond avec contexte métier complet.

---

**Date de création** : 6 février 2026  
**Version** : 1.0  
**Auteur** : Cascade (Senior Software Engineer & Lead Product)
