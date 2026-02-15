# 📋 Plan d'implémentation — Fleet-Mind OS (Système agentique & diagnostic auto-géré)

**Objectif :** Transformer l’Assistant Flotte en Agent IA autonome capable de s’auto-diagnostiquer, de se réparer, de gérer les documents et de déployer sur tous les supports.

---

## État actuel (analyse du code)

| Composant | Existant | Fichier(s) |
|-----------|---------|------------|
| Diagnostic Center (5 tests) | ✅ | `DiagnosticCenter-Simple.tsx` (Réseau, Session, CRUD, Logs, Tables & relations) |
| Bouton "Vérifier Supabase" dans l’Agent | ✅ | `FleetAgentPanel.tsx` → ouvre DiagnosticCenterSimple |
| Réconciliation chauffeur ↔ véhicule | ✅ | `agentTools.ts` : `getCurrentDriverAndVehicle`, `reconcileKmAndSync` |
| Drive par immatriculation | ✅ | Edge `vehicle-history-sheet` : `ensure-folder`, `create-or-update`, racine `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32` |
| OCR ticket / km | ✅ | `FleetAgentPanel.tsx` : Tesseract.js sur photo → `extractKmFromText` → `reconcileKmAndSync` |
| Protocole "Déploie partout" | ✅ (règle 1500) | Supabase functions → Vercel → `deploy-tout.ps1` (EXE, GitHub, APK) |
| Logs sécurisés / rapport | ⚠️ Partiel | `secureLogger.ts` + `localStorage` ; pas de "Copier rapport pour Cursor" |
| Tests Cloud (Drive + Sheets) | ❌ | Aucune route de test écriture/lecture/suppression |
| Intégrité Supabase (orphelins, FK) | ❌ | Pas de détection interventions sans véhicule ni colonnes manquantes |
| Auto-réparation | ❌ | Pas de bouton "Réparer automatiquement" ni SQL/API ciblée |
| Générative UI (widgets) | ⚠️ Partiel | Réponses en bulles ; pas de cartes interactives type "Relevé enregistré" |
| Vérification pré-déploiement | ❌ | Pas de blocage si diagnostic en échec avant déploiement |
| Conversion WebP avant Drive | ❌ | Non implémenté |

---

## Tests de survie supplémentaires et consigne de design

| # | Test / Consigne | Objectif |
|---|------------------|----------|
| 1 | **Test de Vision Fantôme** | Simuler upload ticket d’essence : Conversion WebP → OCR Tesseract → Calcul conso → Enregistrement Supabase. Chaîne complète validée. |
| 2 | **Audit des Liaisons Externes** | Vérifier la **cohérence** : véhicule sans `history_sheet_url` ou sans dossier Drive correspondant → **ÉCHEC**. |
| 3 | **Diagnostic des Permissions (RLS)** | Simuler requête avec rôle **driver** ; vérifier que l’accès aux tables sensibles est **rejeté**. Vital pour la sécurité. |
| 4 | **Check-up Build-Ready** | Vérifier présence et validité de `capacitor.config.ts` (APK) et config Electron (EXE). Si corrompu → **bloquer le bouton "Déploie partout"**. |
| 5 | **Bouton "Réparation par IA"** | Si un test échoue : rapport technique structuré + bouton **"Copier pour Cursor"** incluant **code du fichier fautif** et **erreur exacte** pour réparation par l’IA. |
| 6 | **Consigne de Design** | Améliorer `DiagnosticCenter-Simple.tsx` en **checklist interactive** avec **barres de progression** pour chaque phase : **Cloud**, **Data**, **Build**, **Security**. |

---

## 1. Centre de diagnostic "Zéro Erreur"

### 1.1 Tests Cloud (Drive + Sheets)

**Objectif :** Une fonction de test qui écrit, lit et supprime un fichier sur Google Drive (racine `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`) et une ligne sur Google Sheets pour valider les permissions.

**Implémentation :**

1. **Edge Function `vehicle-history-sheet`** — Nouvelle route `POST /diagnostic-cloud`
   - **Drive :**
     - Créer un fichier texte dans `ROOT_FOLDER_ID` (nom : `_diagnostic_fleet_mind_YYYY-MM-DD-HHmmss.txt`, contenu : `OK`).
     - Lire le fichier (Drive API `files.get` avec `alt=media`).
     - Supprimer le fichier (`files.delete`).
     - Retourner `{ drive: "ok" }` ou `{ drive: "error", message: string }`.
   - **Sheets :**
     - Créer une feuille de test temporaire dans un spreadsheet existant ou dédié "Diagnostic Fleet-Mind" dans la racine Drive (créer si absent).
     - Écrire une ligne (ex. `["diagnostic", "ok", timestamp]`), lire la ligne, supprimer la feuille ou la ligne.
     - Retourner `{ sheets: "ok" }` ou `{ sheets: "error", message: string }`.
   - Réponse globale : `{ drive, sheets, details?: string }` avec CORS.

2. **Front (Diagnostic Center)**
   - Nouveau test **"☁️ Tests Cloud (Drive + Sheets)"** :
     - Appel `POST /functions/v1/vehicle-history-sheet/diagnostic-cloud` (avec `apikey` + `Authorization`).
     - Affichage : vert si `drive === "ok" && sheets === "ok"`, rouge sinon avec `details` ou `message`.
   - Intégrer dans la séquence "Lancer les tests" (après Tables & relations ou en 6ᵉ position).

**Fichiers à créer/modifier :**

- `supabase/functions/vehicle-history-sheet/index.ts` : ajout du bloc `if (path.endsWith("/diagnostic-cloud") && req.method === "POST")` avec logique Drive + Sheets (réutiliser `getAccessToken`, `getOrCreateChildFolder` ou écriture directe dans `ROOT_FOLDER_ID`, et API Sheets pour create/read/clear).
- `src/components/admin/DiagnosticCenter-Simple.tsx` (ou futur `DiagnosticCenterFleetMind.tsx`) : fonction `testCloudDriveSheets()`, ajout au `runTests()`.

---

### 1.2 Intégrité Supabase (relations, colonnes, orphelins)

**Objectif :** Vérifier les relations entre tables (FK), colonnes manquantes et données orphelines (ex. intervention sans véhicule).

**Implémentation :**

1. **Orphelins**
   - **Interventions sans véhicule :**  
     `SELECT i.id, i.vehicule_id FROM interventions i LEFT JOIN vehicles v ON i.vehicule_id = v.id WHERE v.id IS NULL`
   - Optionnel : assignations sans chauffeur/véhicule, véhicules sans organisation, etc.
   - Exposer soit une RPC `get_orphan_interventions()` soit faire le `select` côté client (avec `vehicles(id)` en relation). Si RLS empêche de voir les orphelins, créer une RPC avec `SECURITY DEFINER` qui retourne les ids.

2. **Colonnes manquantes**
   - Option A : Requête `information_schema.columns` via une RPC (ex. `check_required_columns()`) qui vérifie la présence de colonnes critiques (ex. `vehicles.immatriculation`, `interventions.vehicule_id`, etc.).
   - Option B : Côté client, exécuter des `select` ciblés sur des colonnes obligatoires ; si une erreur 42P01 ou message "column ... does not exist", considérer comme échec.

3. **Diagnostic Center**
   - Nouveau test **"🔗 Intégrité données (orphelins)"** :
     - Appel RPC ou requête pour orphelins ; afficher "Aucun orphelin" (vert) ou "N interventions sans véhicule" (orange/rouge) + liste des ids si besoin.
   - Optionnel : test **"Colonnes requises"** (vert si toutes présentes, rouge + nom colonne manquante sinon).

**Fichiers :**

- Nouvelle migration Supabase (optionnel) : `supabase/migrations/YYYYMMDD_rpc_diagnostic_integrity.sql` avec `get_orphan_interventions()` et éventuellement `check_required_columns()`.
- `DiagnosticCenter-Simple.tsx` (ou `DiagnosticCenterFleetMind.tsx`) : appels RPC / requêtes + affichage dans la checklist.

---

### 1.2b Test de Vision Fantôme (chaîne ticket d’essence)

**Objectif :** Simuler l’upload d’un ticket d’essence et vérifier la chaîne complète : Conversion WebP → OCR Tesseract → Calcul conso → Enregistrement Supabase.

**Implémentation :**

1. **Données de test**  
   Image de test : soit image statique embarquée (data URL) simulant un ticket avec kilométrage lisible (ex. "125 000 km"), soit génération canvas avec texte "125000 km" puis export WebP. Pas d’upload réel utilisateur.

2. **Étapes du test (côté client)**  
   - **Conversion WebP :** Canvas → `toBlob('image/webp')` ; vérifier blob non vide et type `image/webp`.  
   - **OCR Tesseract :** `Tesseract.recognize(blob, 'fra+eng')`, extraire le texte.  
   - **Extraction km :** `extractKmFromText(data.text)` ; vérifier nombre cohérent (ex. 125000).  
   - **Calcul conso (optionnel) :** Si ticket contient volume (L) et km, conso = volume / distance ; étape simplifiée OK.  
   - **Enregistrement Supabase :** RPC `diagnostic_vision_phantom_insert_and_rollback` (insert + delete en transaction) ou appel `createIntervention` sur véhicule de test puis suppression.

3. **Critères de succès**  
   WebP ✅, OCR texte ✅, extractKm nombre ✅, conso (optionnel) ✅, Supabase ✅. Sinon → **ÉCHEC** avec message précis.

**Fichiers :** `DiagnosticCenter-Simple.tsx` : `testVisionPhantom()` ; optionnel `src/utils/visionPhantomTest.ts`. Phase **Data** (ou **Vision**).

---

### 1.2c Audit des Liaisons Externes (cohérence Drive / Sheet)

**Objectif :** Vérifier la **cohérence**, pas seulement l’accès. Si un véhicule n’a pas `history_sheet_url` ou son dossier Drive correspondant → **ÉCHEC**.

**Implémentation :**

1. **Règles**  
   Pour chaque véhicule (ou échantillon) : `history_sheet_url` non vide et URL valide ; dossier Drive existant (appel `ensure-folder` ou route `check-folder`). Résultat : liste OK vs liste **ÉCHEC** (manque URL ou dossier manquant).

2. **Backend (optionnel)**  
   Route Edge `POST /audit-external-links` : récupère véhicules, vérifie URL + existence dossier Drive, retourne `{ ok: vehicleId[], failed: { vehicleId, reason }[] }`.

3. **Affichage**  
   Test **"🔗 Audit Liaisons Externes"** : vert "Tous cohérents" ou rouge "N véhicule(s) en ÉCHEC : [liste]". Phase **Data**.

**Fichiers :** Edge `vehicle-history-sheet` (optionnel `/audit-external-links`) ; `DiagnosticCenter-Simple.tsx` : `testAuditExternalLinks()`.

---

### 1.2d Diagnostic des Permissions (RLS)

**Objectif :** Simuler une requête avec un rôle **driver** et vérifier que l’accès aux **tables sensibles** est **rejeté**. Vital pour la sécurité.

**Implémentation :**

1. **Tables sensibles**  
   Ex. `user_profiles`, `organization_members`, `activity_log` — réservées aux admins.

2. **Simulation**  
   RPC `diagnostic_rls_driver_denied()` : fonction `SECURITY DEFINER` qui simule une requête "en tant que" driver (ex. `set_config` ou user_id driver) sur une table sensible ; attendre 0 ligne ou erreur RLS. Si une ligne est retournée → `{ ok: false }`.

3. **Affichage**  
   Test **"🔒 Permissions (RLS)"** : vert "Accès tables sensibles rejeté pour driver" ou rouge "ÉCHEC : un driver peut lire une table sensible". Phase **Security**.

**Fichiers :** `supabase/migrations/YYYYMMDD_rpc_diagnostic_rls.sql` ; `DiagnosticCenter-Simple.tsx` : test RLS dans phase **Security**.

---

### 1.2e Check-up "Build-Ready" (config APK & EXE)

**Objectif :** Vérifier **présence** et **validité** de `capacitor.config.ts` (APK) et config Electron (EXE : `electron-builder.yml` ou section `build` dans `package.json`). Si fichier manquant ou corrompu → **bloquer le bouton "Déploie partout"**.

**Implémentation :**

1. **Vérifications**  
   - APK : `capacitor.config.ts` — présence, champs `appId`, `webDir` (ou équivalent).  
   - EXE : section `build` dans `package.json` ou `electron-builder.yml` — `appId`, `directories.output`, `win.target`.

2. **Comment**  
   Script Node `scripts/check-build-ready.mjs` : lit et parse les configs, écrit `public/build-ready.json` (`{ capacitorOk, electronOk, errors: [] }`). Diagnostic Center fait `fetch('/build-ready.json')`. Si `!capacitorOk || !electronOk` → test **ÉCHEC** et **bouton "Déploie partout" désactivé** (tooltip : "Corriger la config build").

3. **Intégration déploiement**  
   Règle 1500 : avant déploiement, exécuter `node scripts/check-build-ready.mjs` ; si échec, ne pas lancer le déploiement.

**Fichiers :** `scripts/check-build-ready.mjs` ; `DiagnosticCenter-Simple.tsx` : test **"📦 Build-Ready (APK + EXE)"** dans phase **Build** ; exposer `buildReadyFailed` pour désactiver "Déploie partout".

---

### 1.3 Auto-réparation

**Objectif :** Si un problème est détecté, proposer un bouton "Réparer automatiquement" qui exécute le SQL ou l’action API nécessaire.

**Implémentation :**

1. **Actions de réparation définies**
   - **Orphelins interventions :**  
     Bouton "Supprimer les interventions orphelines" → appel RPC `repair_orphan_interventions()` (ou Edge Function) qui fait `DELETE FROM interventions WHERE vehicule_id NOT IN (SELECT id FROM vehicles)` (ou équivalent avec jointure). À exécuter avec un compte service ou RPC `SECURITY DEFINER`.
   - **Tests Cloud en échec :**  
     Pas de réparation auto (problème de permissions / quota) ; afficher "Vérifier PARENT_FOLDER_ID et partage Drive / compte de service".
   - **Échec CRUD / Session / Tables :**  
     Selon le code d’erreur, proposer une action (ex. "Se reconnecter", "Vérifier RLS") avec lien ou bouton.

2. **UI**
   - Pour chaque bloc de test en erreur, afficher un bouton **"Réparer automatiquement"** (ou "Supprimer orphelins", "Relancer les tests", etc.) selon le type d’anomalie.
   - Au clic : appel API / RPC, puis relance du test concerné (ou de tous les tests). Si la réparation échoue → afficher le bouton "Copier le rapport pour Cursor" (voir 1.4).

**Fichiers :**

- Migration : RPC `repair_orphan_interventions()` (ou Edge Function dédiée si préféré).
- `DiagnosticCenter-Simple.tsx` / `DiagnosticCenterFleetMind.tsx` : état "repairLoading", handlers "Réparer", relance des tests.

---

### 1.4 Bouton "Réparation par IA" et rapport pour Cursor

**Objectif :** Si un test échoue, générer un **rapport technique structuré** et un bouton **"Copier pour Cursor"** qui inclut **le code du fichier fautif** et **l’erreur exacte** pour que l’utilisateur puisse le redonner à l’IA et obtenir une réparation immédiate.

**Implémentation :**

1. **Contenu du rapport (texte copié dans le presse-papier)**
   - Titre : `## Rapport Diagnostic Fleet-Mind OS — [date/heure]`
   - Contexte : quel test a échoué (nom + message + errorCode).
   - Action tentée (si réparation) : "Réparer automatiquement (suppression orphelins)" (ou autre).
   - **Erreur exacte :** message d’erreur brut + stack si disponible (sérialisé, PII masquées).
   - **Code du fichier fautif :** selon le test en échec, inclure le contenu (ou extrait pertinent) du fichier concerné :
     - Test Build-Ready → contenu de `capacitor.config.ts` ou section `build` de `package.json` (ou `electron-builder.yml`).
     - Test RLS → extrait de la migration RLS ou politique concernée.
     - Test Vision Fantôme → extrait de `visionPhantomTest.ts` ou `FleetAgentPanel.tsx` (fonction OCR / WebP).
     - Test Cloud / Liaisons → extrait de l’Edge Function ou du composant Diagnostic concerné.
   - Environnement : Supabase project ref, Edge Function, etc. (sans clés secrètes).
   - **Prompt suggéré :** "En te basant sur ce rapport (fichier fautif + erreur exacte ci-dessous), propose la correction (SQL, RPC ou code) pour rétablir le diagnostic au vert."

2. **UI**
   - Quand un test échoue (ou une réparation échoue), afficher un bloc **"Réparation par IA"** avec :
     - Résumé court de l’erreur.
     - Bouton **"Copier pour Cursor"** : `navigator.clipboard.writeText(rapportComplet)` avec le rapport incluant **code du fichier fautif** + **erreur exacte**.
     - Toast "Rapport copié. Colle dans Cursor pour réparation par IA."

3. **Récupération du code fautif**
   - Côté client, le code des fichiers sources n’est pas disponible en runtime. Deux approches :
     - **Option A :** Le rapport contient le **chemin du fichier** et l’**erreur exacte** ; l’utilisateur ouvre le fichier dans Cursor et colle le rapport ; l’IA lit le fichier et corrige.
     - **Option B :** Si un build ou une API expose le contenu des fichiers (ex. endpoint de diagnostic qui lit le repo), inclure l’extrait dans le rapport. Sinon, se limiter à **chemin + erreur exacte** + instructions "Ouvre [fichier] dans Cursor et colle ce rapport."

**Fichiers :**

- `src/utils/diagnosticReport.ts` (nouveau) : `buildCursorReport(failedTest, repairAttempted, error, faultyFilePath?: string, faultyFileSnippet?: string): string` — format markdown avec section "Fichier fautif" (chemin + extrait si fourni) et "Erreur exacte".
- `DiagnosticCenter-Simple.tsx` : pour chaque test en échec, stocker `faultyFilePath` (ex. `src/components/admin/DiagnosticCenter-Simple.tsx`) et optionnellement récupérer un extrait (si disponible) ; état `lastRepairError`, `cursorReport`, bouton **"Copier pour Cursor"**.

---

## 2. Agent IA autonome (remplacement / évolution du chatbot)

**Déjà en place :**

- Réconciliation identité : `getCurrentDriverAndVehicle(organizationId, userEmail)` avant action.
- Tools : `reconcileKmAndSync`, `ensureDriveFolderByImmat`, `syncSheetAfterIntervention`, `extractKmFromText`.
- Vision OCR : photo → Tesseract → km → mise à jour véhicule + Sheet.

**À renforcer :**

1. **Tool calling explicite**
   - Exposer les actions (relevé km, créer dossier Drive, sync Sheet) comme "tools" avec noms et paramètres clairs (pour une future couche LLM ou CopilotKit) : ex. `releve_km`, `ensure_drive_folder`, `sync_sheet`.
   - Fichier : `src/lib/agentTools.ts` — garder les fonctions actuelles, ajouter un registre `FLEET_AGENT_TOOLS = [ { name, description, fn } ]` si besoin pour un usage structuré.

2. **Stockage intelligent (WebP + Drive par immat)**
   - Lors de l’upload d’une photo (ticket, facture) vers Drive : convertir en WebP côté client (canvas + `toBlob('image/webp')`) ou via Edge Function (si l’image est envoyée à l’Edge). Enregistrer dans le dossier du véhicule (immat) sous la racine `1-iYTqLxiYQUDlwHloqlQknfrxAJnAk32`.
   - Réutiliser la structure existante : Organisation → Historique interventions → [IMMAT] → fichier.

**Fichiers :**

- `src/lib/agentTools.ts` : pas de changement obligatoire ; optionnel registre de tools.
- `FleetAgentPanel.tsx` ou service d’upload : conversion WebP avant appel `vehicle-history-sheet` (upload-facture ou nouvelle route) si les factures/tickets sont envoyés depuis l’agent.

---

## 3. Protocole "Déploie partout"

**Existant (règle 1500) :**  
0. Supabase functions deploy --use-api  
1. Vercel --prod  
2. deploy-tout.ps1 (EXE, GitHub, APK)

**À ajouter :**

- **Vérification pré-déploiement :**
  - Avant d’exécuter "Déploie partout", lancer le diagnostic complet (tous les tests, y compris Cloud et intégrité).
  - Si un test **critique** est en échec (Réseau Supabase, Session, CRUD, Tables, ou Tests Cloud), soit :
    - **Option A :** Bloquer le déploiement et afficher "Corrigez le diagnostic avant de déployer."
    - **Option B :** Avertir avec confirmation "Continuer malgré les échecs ?".
  - Intégration : dans la règle 1500 ou dans un script/local UI, appeler d’abord l’API ou le Diagnostic Center (mode headless si possible), puis selon le résultat autoriser ou non l’enchaînement Supabase → Vercel → deploy-tout.ps1.

**Fichiers :**

- `.cursor/rules/1500-deployment-protocol.mdc` : ajouter l’étape "0. Pré-déploiement : lancer le diagnostic complet ; si critique en échec, ne pas déployer (ou demander confirmation)."
- Optionnel : script ou composant "Déploie partout" qui appelle les tests puis lance les commandes.

---

## 4. Design & expérience — Checklist interactive et barres de progression

**Consigne de design :** Améliorer `DiagnosticCenter-Simple.tsx` pour qu’il devienne une **checklist interactive** avec **des barres de progression pour chaque phase** (Cloud, Data, Build, Security).

**Déjà en place :**

- Interface type glassmorphism (slate/backdrop-blur) et Framer Motion dans `FleetAgentPanel` et `DiagnosticCenter-Simple`.
- Checklist verte/rouge pour les 5 tests actuels.

**À ajouter :**

1. **Phases et barres de progression**
   - **Phase Cloud** : Tests Cloud (Drive + Sheets). Barre de progression : 0 % → 100 % selon sous-étapes (Drive write/read/delete, Sheets write/read/clear). Affichage : "Cloud : X/Y sous-tests OK" + barre visuelle (déjà utilisée dans d’autres UI).
   - **Phase Data** : Réseau & Supabase, Tables & relations, Intégrité orphelins, Audit Liaisons Externes, Vision Fantôme (WebP → OCR → Conso → Supabase). Barre : "Data : X/Y tests OK" + progression.
   - **Phase Build** : Check-up Build-Ready (capacitor.config.ts + Electron). Barre : "Build : X/Y configs OK".
   - **Phase Security** : Session & Permissions, CRUD Véhicules (permissions), Diagnostic RLS (driver rejeté). Barre : "Security : X/Y tests OK".
   - Chaque phase affiche une **barre de progression** (composant type `<Progress value={okCount / total * 100} />` ou barre custom avec Framer Motion) et la liste des tests de la phase avec indicateur vert / rouge / orange.

2. **Checklist interactive**
   - Clic sur un test : afficher le détail (message, errorCode, bouton "Réparer" ou "Copier pour Cursor" si en échec).
   - Résumé global en haut : "X / Y tests OK" avec indicateur global (tout vert = santé OK) et état par phase (Cloud, Data, Build, Security).
   - Si un test est en cours : spinner ou état "checking" sur la ligne + mise à jour de la barre de la phase concernée.

3. **Generative UI (réponses en widgets)**
   - Après un relevé km réussi dans l’Agent : carte "Relevé enregistré" (véhicule, km, lien Sheet). Même idée pour "Dossier Drive créé".

**Fichiers :**

- `DiagnosticCenter-Simple.tsx` : restructurer en **4 blocs de phase** (Cloud, Data, Build, Security), chaque bloc avec une barre de progression (`Progress` ou barre custom) et la liste des tests de la phase ; état global "X / Y tests OK" ; checklist interactive (détail au clic, boutons Réparer / Copier pour Cursor).
- `FleetAgentPanel.tsx` : cartes de succès (Relevé, Dossier Drive).

---

## 5. Ordre d’implémentation suggéré

| Phase | Tâche | Priorité |
|-------|--------|----------|
| **1** | Route Edge `POST /diagnostic-cloud` (Drive + Sheets) | Haute |
| **2** | Diagnostic Center : test "Tests Cloud" + affichage | Haute |
| **3** | RPC ou requêtes orphelins + test "Intégrité orphelins" | Haute |
| **4** | RPC `repair_orphan_interventions` + bouton "Réparer automatiquement" | Haute |
| **5** | **Design :** Checklist interactive avec 4 phases (Cloud, Data, Build, Security) et barres de progression | Haute |
| **6** | **Test Vision Fantôme** (WebP → OCR → Conso → Supabase) | Haute |
| **7** | **Audit Liaisons Externes** (history_sheet_url + dossier Drive par véhicule → ÉCHEC si manquant) | Haute |
| **8** | **Diagnostic RLS** (simulation rôle driver, accès tables sensibles rejeté) | Haute |
| **9** | **Check-up Build-Ready** (capacitor.config.ts + Electron) + blocage "Déploie partout" si échec | Haute |
| **10** | **Bouton "Réparation par IA"** : `buildCursorReport` avec **code du fichier fautif** + **erreur exacte** + "Copier pour Cursor" | Haute |
| **11** | Pré-déploiement : lancer diagnostic avant "Déploie partout" (règle 1500) | Moyenne |
| **12** | Generative UI : cartes succès (Relevé, Dossier Drive) dans FleetAgentPanel | Moyenne |
| **13** | Conversion WebP avant upload Drive (optionnel) | Basse |
| **14** | Registre de tools pour Agent (optionnel, pour LLM) | Basse |

---

## 6. Fichiers impactés (résumé)

- `supabase/functions/vehicle-history-sheet/index.ts` — route `diagnostic-cloud`, optionnel `audit-external-links`.
- `supabase/migrations/` — RPC `get_orphan_interventions`, `repair_orphan_interventions`, `diagnostic_rls_driver_denied`, optionnel `diagnostic_vision_phantom_insert_and_rollback`.
- `src/components/admin/DiagnosticCenter-Simple.tsx` — **checklist interactive** avec **4 phases (Cloud, Data, Build, Security)** et **barres de progression** ; tests Cloud, Intégrité, Vision Fantôme, Audit Liaisons, RLS, Build-Ready ; auto-réparation ; bouton **"Copier pour Cursor"** (rapport avec code fautif + erreur exacte).
- `src/utils/diagnosticReport.ts` — `buildCursorReport(..., faultyFilePath?, faultyFileSnippet?)` — rapport markdown avec section "Fichier fautif" et "Erreur exacte".
- `src/utils/visionPhantomTest.ts` (optionnel) — logique test Vision Fantôme (WebP, OCR, extractKm, conso, Supabase).
- `scripts/check-build-ready.mjs` — validation `capacitor.config.ts` + config Electron, écriture `public/build-ready.json`.
- `src/components/agent/FleetAgentPanel.tsx` — cartes de succès (Generative UI).
- `.cursor/rules/1500-deployment-protocol.mdc` — pré-déploiement diagnostic + check Build-Ready ; blocage "Déploie partout" si Build-Ready en échec.

Ce plan peut être suivi phase par phase ; les phases 1 à 10 donnent un Centre de diagnostic **infatigable et exhaustif** avec tests de survie (Vision Fantôme, Liaisons Externes, RLS, Build-Ready), réparation par IA (rapport avec code fautif + erreur exacte) et checklist interactive avec barres de progression par phase (Cloud, Data, Build, Security).
