# 🔧 Guide de Correction - Erreur JWT 401

## ✅ Corrections Appliquées

### 1. Nouveau Système de Gestion des Tokens

**Fichier créé : `/utils/auth.ts`**

Ce fichier contient deux fonctions centralisées pour gérer l'authentification :

#### `getValidAccessToken()`
- Récupère automatiquement la session actuelle
- Vérifie si le token expire dans moins de 5 minutes
- Rafraîchit automatiquement le token si nécessaire
- Retourne un token valide et frais

#### `authenticatedFetch()`
- Wrapper autour de `fetch` standard
- Ajoute automatiquement le header `Authorization` avec un token valide
- Gère la récupération et le rafraîchissement du token
- Logging détaillé pour le débogage

### 2. Fichiers Mis à Jour

#### `/hooks/useOrganizations.ts`
```typescript
// Avant
const accessToken = localStorage.getItem('supabase_access_token');
const response = await fetch(url, {
  headers: { Authorization: `Bearer ${accessToken}` }
});

// Après
const response = await authenticatedFetch(url);
```

**Avantages :**
- ✅ Token toujours valide
- ✅ Rafraîchissement automatique
- ✅ Code plus simple et plus fiable

#### `/components/CompanyAccessManager_Simple.tsx`
- Toutes les fonctions (`loadMembers`, `loadAllUsers`, `handleAddMember`, etc.) utilisent maintenant `authenticatedFetch`
- Plus de gestion manuelle de token
- Messages d'erreur plus clairs

#### `/pages/DiagnosticPage.tsx`
- Utilise `getValidAccessToken()` pour tester la récupération de token
- Utilise `authenticatedFetch()` pour tester les appels API
- Rapport détaillé sur l'état du token (expiration, validité, etc.)

## 🔍 Comment Tester

### Test 1 : Diagnostic Complet
```javascript
// Dans la console navigateur
openDiagnostic()
```

**Résultats attendus :**
```json
{
  "checks": {
    "tokenRetrieval": {
      "success": true,
      "tokenLength": 500
    },
    "tokenDecode": {
      "success": true,
      "payload": {
        "isExpired": false,
        "expiresIn": "3600 seconds"
      }
    },
    "apiCall": {
      "status": 200,
      "ok": true
    }
  }
}
```

### Test 2 : Vérifier les Logs Console

**Logs attendus lors du chargement des organisations :**
```
🔑 Getting valid access token...
🕐 Token expires in 3600 seconds
✅ Valid token obtained
🌐 Making authenticated request to: https://...
🔑 Using token (first 30 chars): eyJhbGciOiJIUzI1NiIsInR5cCI...
========================================
🔍 FETCHING ORGANIZATIONS - START
========================================
👤 User ID: abc-123-def-456
📡 Response status: 200
📡 Response ok: true
✅ Organizations loaded from API: 2
```

### Test 3 : Créer une Organisation

1. Se connecter
2. Créer une organisation
3. Vérifier dans la console :
   ```
   🔑 Getting valid access token...
   ✅ Valid token obtained
   📝 Creating organization...
   👤 Creator user ID: abc-123-def-456
   ✅ Organization created: org_1234567890_abc123
   ✅ Creator added as admin member
   ```

### Test 4 : Ajouter un Membre

1. Ouvrir une organisation
2. Cliquer sur "Gérer l'accès" → "Donner accès"
3. Sélectionner un utilisateur et un rôle
4. Cliquer sur "Ajouter l'accès"
5. Vérifier le message : `"[Nom] a été ajouté avec succès et lié à l'organisation dans Supabase"`

## 🚨 Si l'Erreur 401 Persiste

### Étape 1 : Ouvrir le Diagnostic
```javascript
openDiagnostic()
```

### Étape 2 : Analyser les Résultats

#### Cas 1 : `tokenRetrieval.success = false`
**Problème :** Pas de session active
**Solution :** Cliquer sur "Force Re-login"

#### Cas 2 : `tokenDecode.isExpired = true`
**Problème :** Token expiré
**Solution :** Le système devrait rafraîchir automatiquement. Si ça ne fonctionne pas :
```javascript
// Dans la console
const { data, error } = await supabase.auth.refreshSession()
console.log('Refresh result:', data, error)
```

#### Cas 3 : `apiCall.status = 401`
**Problème :** Le backend rejette le token
**Solutions possibles :**
1. Vérifier les logs du serveur
2. Le token pourrait être valide côté client mais invalide côté serveur
3. Vérifier que `SUPABASE_JWT_SECRET` est correctement configuré sur le serveur

### Étape 3 : Vérifier la Session Supabase

```javascript
// Dans la console navigateur
const { data: { session }, error } = await supabase.auth.getSession()
console.log('Session:', {
  exists: !!session,
  userId: session?.user?.id,
  email: session?.user?.email,
  expiresAt: new Date(session?.expires_at * 1000),
  tokenLength: session?.access_token?.length
})
```

### Étape 4 : Forcer un Rafraîchissement

```javascript
// Dans la console navigateur
const { data, error } = await supabase.auth.refreshSession()
if (error) {
  console.error('Refresh failed:', error)
} else {
  console.log('Refresh successful:', {
    newToken: data.session.access_token.substring(0, 30),
    expiresAt: new Date(data.session.expires_at * 1000)
  })
}
```

### Étape 5 : Test Manuel de l'API

```javascript
// Dans la console navigateur
import { getValidAccessToken } from './utils/auth'

const token = await getValidAccessToken()
console.log('Token:', token?.substring(0, 50))

const response = await fetch(
  'https://[project-id].supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations',
  {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }
)

const data = await response.json()
console.log('Response:', { status: response.status, data })
```

## 📊 Logs du Serveur à Vérifier

Quand le backend reçoit une requête, il devrait afficher :

```
========================================
📋 LISTING USER ORGANIZATIONS - START
========================================
🔑 Raw Authorization header: Bearer eyJhbG...
🔑 Access token extracted: YES
🔑 Token length: 500
🔑 Token parts count: 3
🔍 Attempting to decode token payload...
🔍 Token payload decoded successfully!
✅ Extracted userId: abc-123-def-456
✅ Extracted userEmail: user@example.com
✅ Extracted userRole: admin
🕐 Current timestamp: 1704556800
🕐 Token expiry: 1704560400
🕐 Time until expiry (seconds): 3600
✅ Token decoded successfully
```

**Si vous voyez :**
```
❌ Token expired
```
ou
```
❌ Invalid JWT - cannot decode
```

**Alors le problème vient du token lui-même.**

## 🔧 Solutions Avancées

### Solution 1 : Réinitialiser Complètement la Session

```javascript
// Se déconnecter complètement
await supabase.auth.signOut()
localStorage.clear()
sessionStorage.clear()

// Se reconnecter
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'votre-email',
  password: 'votre-mot-de-passe'
})

console.log('New session:', {
  userId: data.session?.user?.id,
  expiresAt: new Date(data.session?.expires_at * 1000)
})
```

### Solution 2 : Vérifier la Configuration Supabase

Dans `/lib/supabase.ts`, vérifier que le client est correctement configuré :

```typescript
import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../utils/supabase/info'

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      autoRefreshToken: true,  // ✅ Important !
      persistSession: true,     // ✅ Important !
      detectSessionInUrl: true
    }
  }
)
```

### Solution 3 : Écouter les Changements d'Auth

```typescript
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth event:', event, {
    hasSession: !!session,
    userId: session?.user?.id,
    expiresAt: session?.expires_at
  })
  
  if (event === 'TOKEN_REFRESHED') {
    console.log('✅ Token refreshed automatically')
  }
  
  if (event === 'SIGNED_OUT') {
    console.log('🚪 User signed out')
  }
})
```

## 📝 Checklist de Débogage

- [ ] Ouvrir `openDiagnostic()` et vérifier tous les checks
- [ ] Vérifier que `tokenRetrieval.success = true`
- [ ] Vérifier que `tokenDecode.isExpired = false`
- [ ] Vérifier que `apiCall.ok = true`
- [ ] Vérifier les logs console du navigateur
- [ ] Vérifier les logs console du serveur
- [ ] Essayer de se reconnecter si nécessaire
- [ ] Vérifier que la configuration Supabase a `autoRefreshToken: true`

## 🎯 Résultat Attendu

Après ces corrections, vous devriez avoir :

- ✅ Pas d'erreur 401 JWT
- ✅ Token automatiquement rafraîchi
- ✅ Connexion stable sans déconnexions
- ✅ Organisations correctement chargées
- ✅ Gestion des accès fonctionnelle
- ✅ Logs détaillés pour faciliter le débogage

---

**Date de mise à jour :** 6 janvier 2026
**Version :** 3.0 - Système de Token Centralisé
