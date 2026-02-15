# ⚡ Quick Fix - Erreur 401 JWT

## 🚨 Vous avez cette erreur ?

```
❌ Error response body: {"code":401,"message":"Invalid JWT"}
❌ Error fetching organizations: 401
```

## ✅ Solution Rapide (2 minutes)

### Étape 1 : Ouvrir la Console

Appuyez sur **F12** pour ouvrir les outils de développement du navigateur

### Étape 2 : Taper cette commande

Dans l'onglet **Console**, tapez :

```javascript
openTokenDiagnostic()
```

Puis appuyez sur **Entrée**

### Étape 3 : Cliquer sur le bouton rouge

Une page s'ouvre. Cherchez une alerte rouge qui dit :

```
🚨 CRITICAL ISSUE DETECTED
Your session token IS the ANON KEY! This is wrong.
```

Si vous voyez ça, cliquez sur le gros bouton rouge :

```
🔧 Force Re-login to Fix
```

### Étape 4 : Reconnectez-vous

L'application vous déconnecte et vous ramène à la page de login.

Reconnectez-vous avec vos identifiants.

### Étape 5 : Vérifier

L'erreur 401 devrait être résolue !

---

## 🔄 Alternative : Solution Manuelle

Si le bouton ne fonctionne pas, tapez ces commandes dans la console :

```javascript
// 1. Se déconnecter complètement
await supabase.auth.signOut()

// 2. Nettoyer le cache
localStorage.clear()
sessionStorage.clear()

// 3. Recharger la page
window.location.reload()
```

Puis reconnectez-vous.

---

## 📊 Vérifier que c'est corrigé

Après reconnexion, retapez dans la console :

```javascript
openTokenDiagnostic()
```

Vous devriez maintenant voir :

```
✅ Session Token Looks Good
You have a valid user session with a proper JWT token.
```

---

## 🆘 Toujours pas résolu ?

Si l'erreur persiste :

1. **Vérifier les logs de la console** - Il devrait y avoir des messages détaillés
2. **Lire le guide complet** - Voir `/ERREUR-401-JWT-RESOLUTION.md`
3. **Vérifier que vous n'êtes pas déconnecté** - L'erreur peut survenir si votre session a expiré

---

## 💡 Pourquoi ça arrive ?

Le système envoyait la clé publique (ANON_KEY) au lieu de votre token personnel JWT.

Le serveur détecte ça et refuse l'accès (erreur 401).

La reconnexion génère un nouveau token JWT valide.

---

## ✨ Outils de Debug Disponibles

Dans la console, vous avez accès à :

```javascript
openTokenDiagnostic()  // Diagnostic détaillé du token
openDiagnostic()       // Diagnostic général
```

---

**C'est tout ! L'erreur devrait être résolue en 2 minutes.**
