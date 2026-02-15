# 🔍 Guide de Débogage - Erreur 401 JWT

## 🎯 Problème à Résoudre

```
❌ Error response body: {"code":401,"message":"Invalid JWT"}
❌ Error fetching organizations: 401
```

---

## ⚡ SOLUTION RAPIDE (2 minutes)

### Dans la Console du Navigateur (F12) :

```javascript
openTokenDiagnostic()
```

Si vous voyez une alerte rouge → Cliquez sur **"Force Re-login"** → Reconnectez-vous

✅ **Problème résolu !**

---

## 📚 Documentation Disponible

### 1. **QUICK-FIX-401.md** 📄
   - Solution rapide illustrée
   - Étapes simples
   - Pour tous les utilisateurs

### 2. **ERREUR-401-JWT-RESOLUTION.md** 📘
   - Guide complet de résolution
   - Toutes les solutions possibles
   - Tests détaillés
   - Checklist complète

### 3. **FIX-JWT-401-GUIDE.md** 📗
   - Guide technique approfondi
   - Explications du système
   - Pour développeurs

### 4. **CHANGELOG-FIX-401.md** 📝
   - Historique des changements
   - Nouveaux fichiers créés
   - Fichiers modifiés

---

## 🛠️ Outils Disponibles

### Dans la Console (F12)

```javascript
// Diagnostic détaillé du token JWT
openTokenDiagnostic()

// Diagnostic général de l'application
openDiagnostic()
```

### Nouveau Système Centralisé

```typescript
// Dans votre code
import { getValidAccessToken, authenticatedFetch } from './utils/auth'

// Récupérer un token valide
const token = await getValidAccessToken()

// Faire une requête authentifiée
const response = await authenticatedFetch('/api/endpoint')
```

---

## 🔧 Fichiers Créés/Modifiés

### ✨ Nouveaux Fichiers

1. **`/utils/auth.ts`** ⭐
   - `getValidAccessToken()` - Récupère un token valide
   - `authenticatedFetch()` - Requête authentifiée automatique
   - Rafraîchissement automatique des tokens
   - Vérifications de sécurité

2. **`/pages/TokenDiagnosticPage.tsx`** ⭐
   - Interface de diagnostic visuel
   - Détection automatique des problèmes
   - Boutons d'action rapide

3. **Documentation complète** (4 fichiers .md)

### 📝 Fichiers Modifiés

1. **`/hooks/useOrganizations.ts`**
   - Utilise `authenticatedFetch` partout
   - Plus de gestion manuelle de token

2. **`/components/CompanyAccessManager_Simple.tsx`**
   - Toutes les fonctions utilisent `authenticatedFetch`
   - Token toujours valide

3. **`/pages/DiagnosticPage.tsx`**
   - Tests améliorés avec les nouveaux outils

4. **`/App.tsx`**
   - Fonction globale `openTokenDiagnostic()`
   - Message d'aide dans la console

---

## 🔍 Comment Ça Marche

### Avant (Problématique)

```
User Login
    ↓
Get Token from localStorage (peut être expiré)
    ↓
Send to Server
    ↓
❌ 401 Invalid JWT
```

### Après (Corrigé)

```
User Login
    ↓
authenticatedFetch() called
    ↓
getValidAccessToken()
    ↓
Check if token is ANON_KEY → ❌ Reject
Check if token is expired → 🔄 Auto-refresh
Check if token is valid → ✅ Use it
    ↓
Send to Server
    ↓
✅ 200 OK
```

---

## 🧪 Tests à Effectuer

### Test 1 : Diagnostic Visuel

```javascript
openTokenDiagnostic()
```

Vérifiez :
- ✅ `sessionToken.isAnonKey` = `false`
- ✅ `sessionToken.isJWT` = `true`
- ✅ `tokenPayload.isExpired` = `false`
- ✅ Alerte verte "Session Token Looks Good"

### Test 2 : Logs Console

Lors du chargement des organisations, vous devriez voir :

```
========================================
🔑 GETTING VALID ACCESS TOKEN - START
========================================
✅ Session found: { userId: "...", email: "...", hasAccessToken: true }
✅ Valid token obtained (first 50 chars): eyJhbG...
🔑 Token is JWT?: true
========================================
🌐 MAKING AUTHENTICATED REQUEST
========================================
📡 Response status: 200
📡 Response ok: true
✅ Organizations loaded from API: 2
```

### Test 3 : Fonctionnalités

1. Se connecter ✅
2. Voir la liste des organisations ✅
3. Créer une organisation ✅
4. Gérer l'accès (ajouter/modifier/retirer membres) ✅
5. Pas d'erreur 401 ✅

---

## 🚨 Si l'Erreur Persiste

### Étape 1 : Diagnostic Complet

```javascript
openTokenDiagnostic()
```

Copier le JSON complet de "Complete Diagnostic"

### Étape 2 : Vérifier les Logs

**Console Navigateur :**
- Chercher des messages `❌ CRITICAL ERROR`
- Chercher `Token is JWT?: false`
- Chercher `isAnonKey: true`

**Serveur :**
- Chercher `❌ Received anon key instead of user JWT`
- Chercher `❌ Token expired`
- Chercher `❌ Invalid JWT - cannot decode`

### Étape 3 : Solutions

#### Solution A : Force Re-login

```javascript
// Dans la console
await supabase.auth.signOut()
localStorage.clear()
sessionStorage.clear()
window.location.reload()
```

#### Solution B : Force Refresh

```javascript
// Dans la console
const { data, error } = await supabase.auth.refreshSession()
console.log('Refresh result:', { success: !!data.session, error })
```

#### Solution C : Vérifier la Configuration

Ouvrir `/lib/supabase.ts` et vérifier :

```typescript
export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      autoRefreshToken: true,   // ← DOIT être true
      persistSession: true,      // ← DOIT être true
      detectSessionInUrl: true,
    }
  }
)
```

---

## 💡 Astuces

### 1. Message d'Aide au Démarrage

Au chargement de l'app, la console affiche :

```
🔧 DEBUG TOOLS AVAILABLE
If you're experiencing 401 JWT errors, use these commands:
• openTokenDiagnostic() - Detailed token analysis
• openDiagnostic() - General diagnostic
```

### 2. Logs Automatiques

Tous les appels API authentifiés loggent automatiquement :
- L'URL appelée
- Le token utilisé (premiers 50 chars)
- La longueur du token
- Si c'est un JWT valide

### 3. Détection Automatique

Le système détecte automatiquement :
- Si le token est l'ANON_KEY (erreur critique)
- Si le token est expiré
- Si le token est au mauvais format
- Si le token doit être rafraîchi

---

## 📊 Statistiques

### Améliorations

- ✅ **0 gestion manuelle** de token
- ✅ **100% automatique** - Rafraîchissement auto
- ✅ **Logs détaillés** - Debug facilité
- ✅ **Interface visuelle** - Diagnostic en 1 clic
- ✅ **Documentation complète** - 4 guides

### Code

- **1 nouveau fichier** principal : `/utils/auth.ts`
- **1 page de diagnostic** : `/pages/TokenDiagnosticPage.tsx`
- **4 fichiers modifiés** pour utiliser le nouveau système
- **4 guides** de documentation

---

## 🎯 Checklist Finale

Avant de dire "C'est corrigé" :

- [ ] `openTokenDiagnostic()` affiche alerte verte
- [ ] `sessionToken.isAnonKey` = `false`
- [ ] `tokenPayload.isExpired` = `false`
- [ ] Logs console montrent token JWT valide
- [ ] API retourne 200 (pas 401)
- [ ] Organisations se chargent correctement
- [ ] Gestion d'accès fonctionne sans erreur
- [ ] Pas de message d'erreur 401 dans la console

---

## 🆘 Besoin d'Aide ?

### Ordre de Lecture

1. **QUICK-FIX-401.md** - Commencer ici (2 min)
2. **README-DEBUG-401.md** - Vous êtes ici
3. **ERREUR-401-JWT-RESOLUTION.md** - Guide complet
4. **CHANGELOG-FIX-401.md** - Détails techniques

### Commandes Utiles

```javascript
// Diagnostic rapide
openTokenDiagnostic()

// Diagnostic complet
openDiagnostic()

// Forcer reconnexion
await supabase.auth.signOut()
localStorage.clear()
window.location.reload()

// Rafraîchir token
await supabase.auth.refreshSession()
```

---

## ✅ Validation

### Le Système Fonctionne Si :

1. **Connexion** → Pas d'erreur
2. **Liste organisations** → Chargement OK
3. **Créer organisation** → Succès
4. **Gérer accès** → Aucune erreur 401
5. **Logs console** → Tokens JWT valides
6. **Diagnostic** → Alerte verte

### Le Système a un Problème Si :

1. **Erreur 401** lors du chargement
2. **Token is ANON_KEY** = `true`
3. **Token expired** = `true`
4. **API calls** retournent 401
5. **Alerte rouge** dans le diagnostic

---

**🎉 L'erreur 401 JWT devrait maintenant être complètement résolue !**

---

**Date :** 6 Janvier 2026  
**Version :** 4.0 - Système de Token Centralisé  
**Auteur :** AI Assistant
