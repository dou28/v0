# 🔧 GUIDE DE DÉPANNAGE - ERREUR 401 JWT

**Problème**: `❌ Error fetching organizations: 401 {"code":401,"message":"Invalid JWT"}`

---

## 📊 ÉTAPE 1: DIAGNOSTIC INITIAL

### Dans la console du navigateur, tapez:

```javascript
// 1. Vérifier la session Supabase
checkSession()

// 2. Vérifier le token
checkToken()

// 3. Voir les détails du token
const { data: { session } } = await supabase.auth.getSession()
console.log('Session:', session)
console.log('Token (first 100 chars):', session?.access_token?.substring(0, 100))
console.log('Token length:', session?.access_token?.length)
console.log('Is JWT?:', session?.access_token?.split('.').length === 3)
```

### Résultats attendus:

✅ **BON RÉSULTAT:**
```
Session: { user: {...}, access_token: "eyJhbGc..." }
Token length: 500+ caractères
Is JWT?: true (3 parties)
```

❌ **MAUVAIS RÉSULTAT:**
```
Session: null
OU
Token is ANON_KEY
OU  
Is JWT?: false
```

---

## 📊 ÉTAPE 2: VÉRIFIER LES LOGS SERVEUR

### Dans les logs Supabase Edge Functions, cherchez:

```
========================================
🔐 TOKEN VALIDATION - START
========================================
```

### Que voir dans les logs:

1. **✅ Token arrive au serveur:**
   ```
   ✅ Authorization header present
   📋 Header (first 100 chars): Bearer eyJhbGc...
   📋 Token length: 500+
   ```

2. **❌ Token est l'ANON_KEY:**
   ```
   ❌ Token is ANON_KEY!
   ```
   
3. **❌ Format JWT invalide:**
   ```
   ❌ Invalid JWT format - expected 3 parts, got 1
   ```

4. **❌ Erreur de validation Supabase:**
   ```
   ❌ Token validation error: invalid JWT
   ```

---

## 🔧 SOLUTIONS PAR SCÉNARIO

### Scénario A: "No Authorization header"

**Cause**: Le frontend n'envoie pas le token

**Solution**:
1. Vérifiez que vous utilisez `authenticatedFetch()`:
   ```typescript
   // ❌ MAUVAIS
   fetch(url, { headers: { Authorization: `Bearer ${publicAnonKey}` } })
   
   // ✅ BON
   await authenticatedFetch(url)
   ```

2. Vérifiez dans `/hooks/useOrganizations.ts` ligne 28:
   ```typescript
   const response = await authenticatedFetch(url); // ✅ Correct
   ```

---

### Scénario B: "Token is ANON_KEY!"

**Cause**: Le frontend envoie l'ANON_KEY au lieu du JWT utilisateur

**Solution**:
1. **NE JAMAIS** utiliser `publicAnonKey` pour les routes authentifiées
2. Toujours utiliser `authenticatedFetch()` qui récupère le bon token
3. Vérifier que la session existe avant de faire la requête

**Code à corriger**:
```typescript
// ❌ MAUVAIS
const response = await fetch(url, {
  headers: { Authorization: `Bearer ${publicAnonKey}` }
})

// ✅ BON
const response = await authenticatedFetch(url)
```

---

### Scénario C: "Invalid JWT format - expected 3 parts"

**Cause**: Le token n'est pas un JWT valide

**Solution**:
1. Vérifier que vous êtes bien connecté:
   ```javascript
   checkSession() // Doit retourner un objet session
   ```

2. Se reconnecter:
   ```javascript
   forceRelogin()
   ```

3. Vider le cache du navigateur et recharger

---

### Scénario D: "Token validation error"

**Cause**: Le JWT est invalide ou expiré

**Solutions possibles**:

#### D1: Token expiré
```javascript
// Forcer le rafraîchissement du token
const { data, error } = await supabase.auth.refreshSession()
console.log('Token refreshed:', data)
```

#### D2: Token corrompu
```javascript
// Se déconnecter et se reconnecter
await supabase.auth.signOut()
// Puis se reconnecter normalement
```

#### D3: Problème de signature JWT
Le serveur ne peut pas valider la signature. C'est un problème de configuration Supabase.

**Vérifications**:
1. Les variables d'environnement sont-elles correctes?
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

2. Le serveur a-t-il redémarré après les modifications?

---

## 🔍 ÉTAPE 3: TESTS MANUELS

### Test 1: Connexion basique

```javascript
// 1. Se déconnecter
await supabase.auth.signOut()

// 2. Se reconnecter
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'votre@email.com',
  password: 'votre-password'
})

// 3. Vérifier le token
console.log('Access token:', data.session?.access_token)
console.log('Token length:', data.session?.access_token?.length)

// 4. Tester immédiatement l'API
const response = await authenticatedFetch(
  'https://[PROJECT].supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations'
)
console.log('Response:', await response.json())
```

---

### Test 2: Vérifier le token manuellement

```javascript
// Récupérer le token
const { data: { session } } = await supabase.auth.getSession()
const token = session?.access_token

if (!token) {
  console.error('❌ Pas de token!')
} else {
  // Décoder le payload (partie centrale du JWT)
  const parts = token.split('.')
  const payload = JSON.parse(atob(parts[1]))
  
  console.log('Token payload:', payload)
  console.log('User ID:', payload.sub)
  console.log('Expires at:', new Date(payload.exp * 1000))
  console.log('Is expired?:', payload.exp < Date.now() / 1000)
}
```

---

### Test 3: Appel API direct

```javascript
// Récupérer le token
const { data: { session } } = await supabase.auth.getSession()
const token = session?.access_token

// Faire un appel direct
const response = await fetch(
  'https://[PROJECT].supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations',
  {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }
)

console.log('Status:', response.status)
console.log('Response:', await response.json())
```

---

## 🚨 ERREURS COMMUNES

### ❌ Erreur 1: Utiliser publicAnonKey au lieu du JWT

```typescript
// ❌ FAUX
headers: { Authorization: `Bearer ${publicAnonKey}` }

// ✅ CORRECT
const token = await getValidAccessToken()
headers: { Authorization: `Bearer ${token}` }
```

---

### ❌ Erreur 2: Ne pas vérifier la session avant la requête

```typescript
// ❌ FAUX
const response = await authenticatedFetch(url) // Peut échouer si pas de session

// ✅ CORRECT
const { data: { session } } = await supabase.auth.getSession()
if (!session) {
  console.error('No session')
  return
}
const response = await authenticatedFetch(url)
```

---

### ❌ Erreur 3: Token expiré non rafraîchi

```typescript
// ✅ CORRECT - authenticatedFetch() le fait automatiquement
const token = await getValidAccessToken() // Rafraîchit si nécessaire
```

---

## 🎯 CHECKLIST DE VÉRIFICATION

Avant de demander de l'aide, vérifiez:

- [ ] Je suis bien connecté (`checkSession()` retourne une session)
- [ ] J'ai un JWT valide (`checkToken()` affiche un JWT, pas l'ANON_KEY)
- [ ] Le token n'est pas expiré (vérifier `exp` dans le payload)
- [ ] J'utilise `authenticatedFetch()` pour toutes les requêtes authentifiées
- [ ] Le serveur a bien redémarré après les modifications
- [ ] Les logs serveur montrent "🔐 TOKEN VALIDATION - START"
- [ ] J'ai essayé de me déconnecter/reconnecter
- [ ] J'ai vidé le cache du navigateur

---

## 💡 SOLUTIONS RAPIDES

### Solution 1: Reconnexion forcée
```javascript
forceRelogin() // Déconnecte, reconnecte et recharge la page
```

### Solution 2: Rafraîchissement du token
```javascript
const { data, error } = await supabase.auth.refreshSession()
if (error) console.error(error)
else console.log('Token refreshed!')
```

### Solution 3: Reset complet
```javascript
// 1. Déconnexion
await supabase.auth.signOut()

// 2. Vider le localStorage
localStorage.clear()

// 3. Recharger la page
window.location.reload()

// 4. Se reconnecter normalement
```

---

## 📞 BESOIN D'AIDE?

Si après toutes ces étapes le problème persiste:

1. **Copiez les logs serveur** (section TOKEN VALIDATION)
2. **Copiez le résultat de** `checkSession()` et `checkToken()`
3. **Notez quand l'erreur apparaît** (après connexion? après X minutes?)
4. **Partagez ces informations** pour un diagnostic plus précis

---

**✅ Dans 99% des cas, le problème vient de l'envoi de l'ANON_KEY au lieu du JWT ou d'un token expiré. Utilisez toujours `authenticatedFetch()`!**
