# 📝 CHANGEMENTS DE CODE - CORRECTION JWT

**Date**: 6 janvier 2026  
**Objectif**: Corriger l'erreur 401 "Invalid JWT"

---

## 🔧 FICHIERS MODIFIÉS

### 1. `/supabase/functions/server/index.tsx`

#### Fonction `extractUserIdFromToken` (RÉÉCRITE)

**AVANT** ❌ (insécure - décodage manuel):
```typescript
async function extractUserIdFromToken(authHeader: string | undefined): Promise<string | null> {
  if (!authHeader) return null;
  
  const token = authHeader.replace('Bearer ', '');
  const parts = token.split('.');
  
  if (parts.length !== 3) return null;
  
  try {
    // PROBLÈME: Décodage manuel sans vérification de signature!
    const payload = JSON.parse(atob(parts[1]));
    return payload.sub || null;
  } catch (e) {
    return null;
  }
}
```

**APRÈS** ✅ (sécurisé - validation Supabase):
```typescript
async function extractUserIdFromToken(authHeader: string | undefined): Promise<{ userId: string | null; error: string | null }> {
  if (!authHeader) {
    return { userId: null, error: 'Authorization header manquant' };
  }

  const token = authHeader.replace('Bearer ', '');
  
  // Vérifier que ce n'est pas l'ANON_KEY
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (token === anonKey) {
    return { userId: null, error: 'ANON_KEY reçue au lieu d\'un JWT utilisateur' };
  }

  // Vérifier le format JWT
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { userId: null, error: 'Format JWT invalide' };
  }

  try {
    // ✅ CORRECTION: Utiliser supabaseAdmin.auth.getUser() pour validation sécurisée
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error) {
      return { userId: null, error: `Token invalide: ${error.message}` };
    }
    
    if (!user) {
      return { userId: null, error: 'Pas d\'utilisateur dans le token' };
    }
    
    return { userId: user.id, error: null };
  } catch (e: any) {
    return { userId: null, error: `Erreur validation JWT: ${e.message}` };
  }
}
```

**Différences clés**:
1. ✅ Utilise `supabaseAdmin.auth.getUser(token)` pour valider le JWT
2. ✅ Vérifie la signature cryptographique du token
3. ✅ Retourne un objet `{ userId, error }` au lieu de juste `userId | null`
4. ✅ Vérifie que le token n'est pas l'ANON_KEY
5. ✅ Messages d'erreur détaillés pour faciliter le debug

---

#### Nouvelle route: `/diagnostic/test-jwt` (AJOUTÉE)

```typescript
app.post("/make-server-9031a145/diagnostic/test-jwt", async (c) => {
  const diagnosticResults: any = {
    timestamp: new Date().toISOString(),
    tests: []
  };
  
  try {
    const authHeader = c.req.header('Authorization');
    
    // Test 1: Authorization Header
    diagnosticResults.tests.push({
      name: 'Authorization Header',
      passed: !!authHeader,
      value: authHeader ? authHeader.substring(0, 100) + '...' : null
    });
    
    if (!authHeader) return c.json(diagnosticResults);
    
    const token = authHeader.replace('Bearer ', '');
    
    // Test 2: Is ANON_KEY?
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const isAnonKey = token === anonKey;
    diagnosticResults.tests.push({
      name: 'Is ANON_KEY',
      passed: !isAnonKey,
      value: isAnonKey ? 'Token is ANON_KEY!' : 'Token is NOT ANON_KEY'
    });
    
    // Test 3: JWT Format
    const parts = token.split('.');
    diagnosticResults.tests.push({
      name: 'JWT Format',
      passed: parts.length === 3,
      value: `${parts.length} parts (expected 3)`
    });
    
    // Test 4: Decode Payload
    let payload = parts[1];
    while (payload.length % 4 !== 0) payload += '=';
    const decodedPayload = JSON.parse(atob(payload));
    
    diagnosticResults.tests.push({
      name: 'Decode Payload',
      passed: true,
      value: {
        sub: decodedPayload.sub,
        email: decodedPayload.email,
        exp: decodedPayload.exp,
        is_expired: decodedPayload.exp < Math.floor(Date.now() / 1000)
      }
    });
    
    // Test 5: Supabase Admin Validation
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    diagnosticResults.tests.push({
      name: 'Supabase Admin Validation',
      passed: !error && !!user,
      value: error ? error.message : `User validated: ${user?.email}`,
      user: user ? {
        id: user.id,
        email: user.email,
        role: user.user_metadata?.role
      } : null
    });
    
    return c.json(diagnosticResults);
  } catch (error: any) {
    diagnosticResults.error = error.message;
    return c.json(diagnosticResults, 500);
  }
});
```

**Utilité**: Permet de tester la validation JWT étape par étape depuis le frontend.

---

#### Routes mises à jour pour utiliser le nouveau format

**AVANT** ❌:
```typescript
app.get("/make-server-9031a145/organizations/my-organizations", async (c) => {
  const userId = await extractUserIdFromToken(c.req.header('Authorization'));
  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  // ...
});
```

**APRÈS** ✅:
```typescript
app.get("/make-server-9031a145/organizations/my-organizations", async (c) => {
  const authHeader = c.req.header('Authorization');
  const { userId, error } = await extractUserIdFromToken(authHeader);
  
  if (error || !userId) {
    console.error('❌ Token validation failed:', error);
    return c.json({ code: 401, message: error || 'Invalid JWT' }, 401);
  }
  
  console.log('✅ User authenticated:', userId);
  // ...
});
```

---

### 2. `/utils/initDebugTools.ts` (AJOUTÉE/MODIFIÉE)

#### Nouvelles fonctions globales:

```typescript
// Fonction testJWT() - Teste la validation JWT complète
(window as any).testJWT = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { error: 'No session' };
  
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/diagnostic/test-jwt`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  const diagnosticResults = await response.json();
  console.log('📊 DIAGNOSTIC RESULTS:', diagnosticResults);
  return diagnosticResults;
};

// Fonction testAuthFetch() - Teste authenticatedFetch() complète
(window as any).testAuthFetch = async () => {
  const { getValidAccessToken } = await import('./auth');
  const token = await getValidAccessToken();
  
  if (!token) return { error: 'No token' };
  
  const url = `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/my-organizations`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    return { error: errorText, status: response.status };
  }
  
  return await response.json();
};
```

**Utilité**: Permet de tester facilement la validation JWT depuis la console du navigateur.

---

### 3. `/hooks/useOrganizations.ts` (MODIFIÉE)

#### Message d'erreur amélioré:

**AJOUT**:
```typescript
if (response.status === 401) {
  console.error('');
  console.error('╔══════════════════════════════════════════════════════════╗');
  console.error('║  🔒 ERREUR 401: AUTHENTIFICATION INVALIDE               ║');
  console.error('╟──────────────────────────────────────────────────────────╢');
  console.error('║  Votre session est invalide ou expirée.                ║');
  console.error('║                                                          ║');
  console.error('║  📋 Actions recommandées:                               ║');
  console.error('║  1. Tapez: checkSession()  pour voir votre session     ║');
  console.error('║  2. Tapez: checkToken()    pour voir votre token       ║');
  console.error('║  3. Tapez: forceRelogin()  pour vous reconnecter       ║');
  console.error('║                                                          ║');
  console.error('║  💡 Problème persistant?                                ║');
  console.error('║  Tapez: testAuthFetch()                                 ║');
  console.error('╚══════════════════════════════════════════════════════════╝');
  console.error('');
}
```

**Utilité**: Affiche des instructions claires quand l'erreur 401 se produit.

---

## 🎯 RÉSUMÉ DES CHANGEMENTS

### Sécurité ✅
- ✅ Validation JWT cryptographiquement sécurisée
- ✅ Vérification de la signature du token
- ✅ Protection contre l'envoi de l'ANON_KEY

### Diagnostics ✅
- ✅ Endpoint `/diagnostic/test-jwt` pour tester la validation
- ✅ Fonctions `testJWT()` et `testAuthFetch()` dans la console
- ✅ Messages d'erreur détaillés et instructifs

### Stabilité ✅
- ✅ Gestion d'erreur robuste
- ✅ Logs détaillés pour faciliter le debug
- ✅ Format de retour cohérent `{ userId, error }`

---

## 🔐 POURQUOI CES CHANGEMENTS ?

### Problème initial
Le serveur décodait manuellement le JWT sans vérifier sa signature cryptographique. N'importe qui pouvait forger un JWT et s'authentifier.

### Solution appliquée
Utiliser `supabaseAdmin.auth.getUser(token)` qui:
1. Valide la signature avec `JWT_SECRET`
2. Vérifie que le token n'est pas expiré
3. Retourne les données de l'utilisateur si valide
4. Refuse les tokens forgés ou invalides

---

**Résultat**: Authentification **sécurisée** et **fiable** ! 🎉
