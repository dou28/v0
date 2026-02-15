# 🚨 SOLUTION IMMÉDIATE - ERREUR 401 JWT

**Problème**: Erreur 401 "Invalid JWT" lors de la récupération des organisations

---

## 🎯 TEST EN 2 ÉTAPES

### ÉTAPE 1: Ouvrez la console du navigateur

Appuyez sur **F12** ou **Clic droit → Inspecter**

### ÉTAPE 2: Tapez cette commande

```javascript
testAuthFetch()
```

---

## 📊 INTERPRÉTATION DES RÉSULTATS

### ✅ SI VOUS VOYEZ: "TEST COMPLETED SUCCESSFULLY"

**Signification**: Tout fonctionne parfaitement !

**Solution**: L'erreur vient probablement d'un problème temporaire. Rafraîchissez la page avec **Ctrl+R** ou **F5**.

---

### ❌ SI VOUS VOYEZ: "No token" ou "No session"

**Signification**: Vous n'êtes PAS connecté

**Solution**: Connectez-vous d'abord en tapant dans la console:

```javascript
await supabase.auth.signInWithPassword({
  email: "admin@example.com",
  password: "Admin123!"
})
```

Puis testez à nouveau:

```javascript
testAuthFetch()
```

---

### ❌ SI VOUS VOYEZ: "Token is ANON_KEY!"

**Signification**: Le système envoie la clé publique au lieu du JWT utilisateur

**Solution**: C'est un BUG critique. La session est corrompue.

```javascript
// 1. Nettoyez tout
forceRelogin()

// 2. La page va recharger
// 3. Reconnectez-vous normalement
```

---

### ❌ SI VOUS VOYEZ: "Supabase validation failed"

**Signification**: Le JWT est invalide ou le serveur ne peut pas le valider

**Solution possibles**:

#### Option A: Token expiré
```javascript
// Rafraîchir le token
const { data } = await supabase.auth.refreshSession()
console.log('Token refreshed:', data)

// Retester
testAuthFetch()
```

#### Option B: Serveur pas redémarré
Le serveur Edge Functions n'a peut-être pas encore appliqué les modifications.

**Attendez 10-15 secondes** puis réessayez.

#### Option C: Variables d'environnement incorrectes
Les clés Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) sont peut-être incorrectes.

---

## 🔧 COMMANDES UTILES

```javascript
// Vérifier si vous êtes connecté
checkSession()

// Vérifier si vous avez un token valide
checkToken()

// Tester la validation JWT complète
testJWT()

// Tester l'appel API authenticatedFetch()
testAuthFetch()

// Nettoyer et forcer une reconnexion
forceRelogin()
```

---

## 🎯 SCÉNARIO LE PLUS PROBABLE

Dans **99% des cas**, le problème est:

1. ❌ **Vous n'êtes pas vraiment connecté**
   - La page de login ne crée pas de session Supabase
   - Solution: Connectez-vous manuellement avec `supabase.auth.signInWithPassword()`

2. ❌ **Le serveur envoie l'ANON_KEY au lieu du JWT**
   - Solution: Utilisez `forceRelogin()` puis reconnectez-vous

3. ❌ **Le serveur n'a pas redémarré**
   - Solution: Attendez 15 secondes et réessayez

---

## ✅ VÉRIFICATION FINALE

Une fois le problème résolu, vous devriez voir:

```
✅ Token obtained!
🌐 Testing real API call to /organizations/my-organizations...
📊 Response status: 200
✅ API call successful!
📊 Organizations: { organizations: [...] }
```

---

## 📞 SI LE PROBLÈME PERSISTE

Partagez le résultat COMPLET de:

```javascript
testAuthFetch()
```

Et aussi:

```javascript
checkSession()
```

Ces informations permettront de diagnostiquer le problème exact.
