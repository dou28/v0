# 🚀 Guide Playwright - Full Site Audit

## 📋 Vue d'ensemble

Ce dossier contient les tests automatisés Playwright pour vérifier la santé complète de l'application.

## 🎯 Script Principal

**`full-site-audit.spec.ts`** : Test complet qui simule un utilisateur parcourant l'application.

### Tests inclus :

1. **✅ Page principale - Chargement sans erreur**
   - Vérifie que l'application se charge (statut 200)
   - Détecte les erreurs réseau critiques (401, 403, 500)
   - Vérifie l'absence d'écrans blancs

2. **🔐 Intégrité du Tunnel Supabase**
   - Surveille toutes les requêtes Supabase
   - Détecte les erreurs JWT (401)
   - Détecte les erreurs de permissions RLS (403)
   - Détecte les erreurs serveur (500+)

3. **🎯 Test Critique - Réactivité des Boutons**
   - Teste les boutons "Modifier", "Ajouter", "Supprimer"
   - Vérifie qu'ils sont cliquables et réactifs
   - Détecte les erreurs lors des interactions

4. **📱 Absence d'écrans blancs**
   - Vérifie que l'application affiche toujours du contenu
   - Détecte les erreurs fatales

5. **🐛 Vérification des erreurs JavaScript**
   - Capture les erreurs JS critiques
   - Ignore les warnings non-critiques

6. **⚡ Performance - Temps de chargement**
   - Vérifie que l'application se charge en moins de 10 secondes

---

## 🛠️ Installation

Playwright est déjà installé dans le projet. Si besoin, réinstallez les navigateurs :

```bash
npx playwright install
```

---

## 🚀 Utilisation

### Option 1 : Interface UI (Recommandé)

```bash
npm run test:audit:ui
```

Ouvre une interface graphique où vous pouvez :
- Voir le robot naviguer en temps réel
- Voir les captures d'écran en cas d'erreur
- Relancer les tests individuellement

### Option 2 : Mode Headed (Voir le navigateur)

```bash
npm run test:audit -- --headed
```

Lance les tests avec le navigateur visible.

### Option 3 : Mode Debug

```bash
npm run test:debug
```

Ouvre Playwright Inspector pour déboguer étape par étape.

### Option 4 : Terminal (Mode silencieux)

```bash
npm run test:audit
```

Lance les tests en mode headless (sans interface).

---

## 📊 Résultats

### Rapport HTML

Après chaque exécution, un rapport HTML est généré :

```bash
npx playwright show-report
```

### Captures d'écran

Les captures d'écran en cas d'échec sont sauvegardées dans :
```
test-results/
```

### Vidéos

Les vidéos des tests qui échouent sont sauvegardées dans :
```
test-results/
```

---

## 🔧 Configuration

La configuration Playwright se trouve dans `playwright.config.ts` :

- **Base URL** : `http://localhost:5173`
- **Timeout** : 30 secondes par test
- **Web Server** : Démarre automatiquement `npm run dev` avant les tests
- **Screenshots** : Activés en cas d'échec
- **Vidéos** : Activés en cas d'échec

---

## 🎯 Workflow Recommandé

### Avant chaque commit :

```bash
# 1. Démarrer l'application (dans un terminal)
npm run dev

# 2. Lancer les tests (dans un autre terminal)
npm run test:audit:ui
```

### Après chaque réparation :

```bash
# Relancer les tests pour vérifier que rien n'est cassé
npm run test:audit
```

---

## 🐛 Dépannage

### Erreur : "Cannot find module '@playwright/test'"

```bash
npm install
npx playwright install
```

### Erreur : "Navigation timeout"

Vérifiez que l'application tourne sur `http://localhost:5173` :

```bash
npm run dev
```

### Erreur : "Port 5173 already in use"

Arrêtez l'autre instance ou changez le port dans `playwright.config.ts`.

---

## 📝 Notes

- Les tests sont conçus pour être **non-destructifs** (ils ne modifient pas les données)
- Les tests peuvent échouer si l'application nécessite une authentification (c'est normal)
- Les erreurs 401/403 sont **détectées et rapportées** mais ne font pas échouer tous les tests
- Les captures d'écran et vidéos sont automatiquement générées en cas d'échec

---

## 🎓 Astuce pour Cursor

Après chaque réparation de code, lancez :

```bash
npm run test:audit
```

Cela garantit que vos modifications n'ont rien cassé ailleurs dans l'application.

---

**Date de création** : 25 janvier 2026  
**Statut** : ✅ Prêt à l'emploi
