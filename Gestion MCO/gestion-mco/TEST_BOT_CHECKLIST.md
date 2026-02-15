# ✅ CHECKLIST TEST BOT TELEGRAM

## 🎯 Tests à effectuer après chaque déploiement

### 1. Navigation de base
- [ ] Ouvrir le Bot Telegram
- [ ] Sélectionner une organisation
- [ ] Menu principal s'affiche avec : Véhicules / Chauffeurs / Statistiques / Changer Org

### 2. Véhicules - Consultation simple
- [ ] Cliquer "🚗 Véhicules"
- [ ] Grille véhicules s'affiche (marque + couleur + année)
- [ ] Cliquer sur UN véhicule
- [ ] **✅ ATTENDU** : Fiche détaillée s'ouvre (huile, pneus, liquide, km, immatriculation)
- [ ] **❌ SI ERREUR** : "Session expirée" ou rien ne se passe

### 3. Véhicules - Multi-sélection
- [ ] Cliquer "🚗 Véhicules"
- [ ] Cliquer sur véhicule 1 → ✅ apparaît
- [ ] Cliquer sur véhicule 2 → ✅ apparaît
- [ ] Cliquer "🚀 Valider"
- [ ] **✅ ATTENDU** : "2 véhicule(s) sélectionné(s)" + boutons Huile/Liquide/Pneus
- [ ] Cliquer "🛢️ Huile"
- [ ] **✅ ATTENDU** : Infos huile des 2 véhicules

### 4. Chauffeurs - Consultation simple
- [ ] Cliquer "👤 Chauffeurs"
- [ ] Grille chauffeurs s'affiche (prénom + nom)
- [ ] Cliquer sur UN chauffeur
- [ ] **✅ ATTENDU** : Fiche détaillée s'ouvre (tel, email, carte pro, etc.)
- [ ] **❌ SI ERREUR** : "Session expirée" ou rien ne se passe

### 5. Chauffeurs - Multi-sélection
- [ ] Cliquer "👤 Chauffeurs"
- [ ] Cliquer sur chauffeur 1 → ✅ apparaît
- [ ] Cliquer sur chauffeur 2 → ✅ apparaît
- [ ] Cliquer "🚀 Valider"
- [ ] **✅ ATTENDU** : Récapitulatif avec tel/email des 2 chauffeurs

### 6. IA Groq (si configurée)
- [ ] Envoyer message texte : "quelle est l'immatriculation de la passat"
- [ ] **✅ ATTENDU** : Réponse de l'IA avec l'immatriculation
- [ ] **❌ SI ERREUR** : "IA temporairement indisponible" ou timeout

---

## 🔍 Diagnostics en cas d'erreur

### "Session expirée"
→ Problème : Cache multi-sélection non initialisé
→ Solution : Vérifier callbacks `vsel:`, `dsel:` et logique de détection

### Véhicules/Chauffeurs ne s'ouvrent pas
→ Problème : Callbacks incorrects ou handlers manquants
→ Solution : Vérifier logs Supabase Edge Function

### IA ne répond pas
→ Problème : GROQ_API_KEY manquante ou invalide
→ Solution : Vérifier secrets Supabase

---

## 📊 Logs à vérifier

**Dashboard Supabase** → **Edge Functions** → **telegram-webhook** → **Logs**

Chercher :
- `🧠 Texte libre détecté` (IA)
- `🔑 GROQ_API_KEY présente: true` (IA)
- `❌ Erreur` (toute erreur)
- Callbacks reçus : `vsel:`, `dsel:`, `vval:`, `dval:`

---

## 🚀 Commande de déploiement

```bash
cd "e:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
supabase functions deploy telegram-webhook --no-verify-jwt --use-api
```

**Après chaque déploiement** : Tester au minimum points 2 et 4 (consultation simple)
