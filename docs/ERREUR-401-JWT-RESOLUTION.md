# 🔧 Résolution de l'Erreur 401 "Invalid JWT"

## 🎯 Problème

Vous recevez l'erreur suivante :
```
❌ Error response body: {"code":401,"message":"Invalid JWT"}
❌ Error fetching organizations: 401
```

## 🔍 Diagnostic Rapide

### Étape 1 : Ouvrir l'Outil de Diagnostic Token

Dans la **console du navigateur** (F12), tapez :

```javascript
openTokenDiagnostic()
```

Cela ouvrira une page de diagnostic détaillée.

### Étape 2 : Identifier le Problème

Sur la page de diagnostic, vérifiez ces valeurs :

#### ✅ CE QUI DEVRAIT ÊTRE BON :
```json
{
  "sessionToken": {
    "isAnonKey": false,     // ← DOIT être false
    "isJWT": true,          // ← DOIT être true
    "length": 500+          // ← Environ 500-800 caractères
  },
  "tokenPayload": {
    "sub": "uuid-...",      // ← Votre ID utilisateur
    "email": "votre@email", // ← Votre email
    "isExpired": false      // ← DOIT être false
  },
  "comparison": {
    "sessionTokenMatchesAnonKey": false  // ← TRÈS IMPORTANT: false
  }
}
```

#### ❌ PROBLÈME CRITIQUE DÉTECTÉ :

Si vous voyez ceci :
```json
{
  "sessionToken": {
    "isAnonKey": true,  // ← PROBLÈME!
  },
  "comparison": {
    "sessionTokenMatchesAnonKey": true  // ← PROBLÈME!
  }
}
```

**Cela signifie que votre session contient la clé publique au lieu d'un vrai token JWT utilisateur.**

## 🛠️ Solutions

### Solution 1 : Force Re-login (La Plus Simple)

1. Sur la page de diagnostic token, cliquez sur le bouton **"Force Re-login"**
2. Ou dans la console :
   ```javascript
   // Nettoyer complètement la session
   await supabase.auth.signOut()
   localStorage.clear()
   sessionStorage.clear()
   window.location.reload()
   ```
3. Reconnectez-vous avec vos identifiants

### Solution 2 : Rafraîchir le Token

1. Sur la page de diagnostic token, cliquez sur **"Force Token Refresh"**
2. Ou dans la console :
   ```javascript
   const { data, error } = await supabase.auth.refreshSession()
   console.log('Refresh result:', { 
     success: !!data.session, 
     error: error?.message 
   })
   ```

### Solution 3 : Vérifier la Configuration Supabase

Vérifiez que `/lib/supabase.ts` contient :

```typescript
import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../utils/supabase/info'

export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      autoRefreshToken: true,   // ✅ IMPORTANT
      persistSession: true,      // ✅ IMPORTANT
      detectSessionInUrl: true,
      storage: window.localStorage,  // Utiliser localStorage
    }
  }
)
```

## 📊 Logs à Vérifier

### Logs du Navigateur (Console)

Quand vous vous connectez, vous devriez voir :
```
========================================
🔑 GETTING VALID ACCESS TOKEN - START
========================================
✅ Session found: {
  userId: "abc-123-...",
  email: "votre@email",
  hasAccessToken: true,
  tokenLength: 500
}
🕐 Token expires in 3600 seconds (60 minutes)
✅ Valid token obtained (first 50 chars): eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
🔑 Token is JWT?: true
========================================
```

**Si vous voyez :**
```
❌ CRITICAL ERROR: Session access_token is the ANON KEY!
```

**Alors votre session est corrompue. Utilisez Solution 1.**

### Logs du Serveur

Le serveur devrait afficher :
```
========================================
📋 LISTING USER ORGANIZATIONS - START
========================================
🔑 Raw Authorization header: Bearer eyJhbG...
🔑 Access token extracted: YES
🔑 Token length: 500+
🔑 Token parts count: 3
✅ Extracted userId: abc-123-def-456
✅ Extracted userEmail: user@example.com
✅ Token decoded successfully
```

**Si le serveur affiche :**
```
❌ Received anon key instead of user JWT
```
ou
```
❌ Token expired
```
ou
```
❌ Invalid JWT - cannot decode
```

**Alors le problème vient du token envoyé par le client.**

## 🔄 Flux Normal d'Authentification

### 1. Login (SignIn)
```javascript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
})

// data.session.access_token devrait être un JWT, PAS l'anon key
```

### 2. Récupération du Token
```javascript
import { getValidAccessToken } from './utils/auth'

const token = await getValidAccessToken()
// token devrait être un JWT utilisateur valide
```

### 3. Requête API
```javascript
import { authenticatedFetch } from './utils/auth'

const response = await authenticatedFetch(
  'https://[project-id].supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations'
)
// authenticatedFetch gère automatiquement le token
```

## 🧪 Tests Manuels

### Test 1 : Vérifier la Session

```javascript
const { data: { session } } = await supabase.auth.getSession()

console.log({
  hasSession: !!session,
  userId: session?.user?.id,
  email: session?.user?.email,
  tokenLength: session?.access_token?.length,
  tokenFirst50: session?.access_token?.substring(0, 50),
  isJWT: session?.access_token?.split('.').length === 3
})
```

**Résultat attendu :**
```javascript
{
  hasSession: true,
  userId: "uuid-format",
  email: "votre@email",
  tokenLength: 500+,
  tokenFirst50: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  isJWT: true
}
```

### Test 2 : Décoder le Token

```javascript
const { data: { session } } = await supabase.auth.getSession()
const token = session?.access_token

if (token) {
  const parts = token.split('.')
  const payload = JSON.parse(atob(parts[1]))
  
  console.log('Token Payload:', {
    sub: payload.sub,           // Votre user ID
    email: payload.email,       // Votre email
    role: payload.role,         // Votre rôle
    exp: payload.exp,           // Timestamp d'expiration
    expiresAt: new Date(payload.exp * 1000).toISOString()
  })
}
```

### Test 3 : Tester l'API

```javascript
import { authenticatedFetch } from './utils/auth'

try {
  const response = await authenticatedFetch(
    'https://[project-id].supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations'
  )
  
  const data = await response.json()
  
  console.log('API Response:', {
    status: response.status,
    ok: response.ok,
    data: data
  })
} catch (error) {
  console.error('API Error:', error)
}
```

## 📋 Checklist Complète

- [ ] Ouvrir `openTokenDiagnostic()` dans la console
- [ ] Vérifier que `sessionToken.isAnonKey = false`
- [ ] Vérifier que `sessionToken.isJWT = true`
- [ ] Vérifier que `tokenPayload.isExpired = false`
- [ ] Vérifier que `comparison.sessionTokenMatchesAnonKey = false`
- [ ] Si problème détecté, cliquer sur "Force Re-login"
- [ ] Après reconnexion, relancer le diagnostic
- [ ] Vérifier les logs console (frontend et backend)
- [ ] Tester une requête API avec `authenticatedFetch`

## 🚨 Cas Particuliers

### Cas 1 : Token Expiré

**Symptôme :**
```
❌ Token expired
```

**Solution :**
Le système devrait rafraîchir automatiquement le token. Si ça ne fonctionne pas :
```javascript
const { data, error } = await supabase.auth.refreshSession()
if (error) {
  // Token non rafraîchissable, reconnexion nécessaire
  await supabase.auth.signOut()
  window.location.reload()
}
```

### Cas 2 : Pas de Session Active

**Symptôme :**
```
❌ No active session
```

**Solution :**
```javascript
// Reconnecter l'utilisateur
window.location.href = '/'
```

### Cas 3 : Session Corrompue

**Symptôme :**
```
❌ Session access_token is the ANON KEY
```

**Solution :**
```javascript
// Nettoyer complètement
await supabase.auth.signOut()
localStorage.clear()
sessionStorage.clear()
window.location.reload()
```

## 🎯 Résultat Final Attendu

Après avoir suivi ces étapes, vous devriez avoir :

✅ **Token Diagnostic :**
- `sessionToken.isAnonKey`: `false`
- `sessionToken.isJWT`: `true`
- `tokenPayload.isExpired`: `false`
- `comparison.sessionTokenMatchesAnonKey`: `false`

✅ **Logs Console :**
```
✅ Valid token obtained (first 50 chars): eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
🔑 Token is JWT?: true
```

✅ **Logs Serveur :**
```
✅ Token decoded successfully - User: abc-123-def-456 (user@example.com) (role: admin)
✅ Found 2 organizations (admin access)
```

✅ **API Response :**
```
Status: 200
OK: true
Organizations: [...]
```

## 📞 Support

Si le problème persiste après avoir suivi toutes ces étapes :

1. Exporter le diagnostic complet :
   ```javascript
   openTokenDiagnostic()
   // Copier le JSON complet de "Complete Diagnostic"
   ```

2. Vérifier les logs du serveur Edge Function

3. Partager ces informations pour un diagnostic approfondi

---

**Dernière mise à jour :** 6 janvier 2026
**Version :** 4.0 - Système de Diagnostic Token Complet
