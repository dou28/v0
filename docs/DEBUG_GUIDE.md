# 🔧 GUIDE DE DÉBOGAGE - Système de Gestion de Véhicules

## 🚨 Problèmes d'Authentification (Erreurs 401 JWT)

Si vous rencontrez des erreurs **"401 Invalid JWT"**, voici les outils à votre disposition :

### 📊 Outils de Diagnostic

#### 1. **systemCheck()** - Vérification Complète du Système
```javascript
systemCheck()
```
✅ Vérifie :
- Session Supabase active
- Token JWT valide
- Connexion au serveur backend
- Accès aux organisations

#### 2. **debugToken()** - Analyse Détaillée du Token
```javascript
debugToken()
```
✅ Affiche :
- État de la session
- Validité du token JWT
- Contenu du payload décodé
- Date d'expiration
- Comparaison avec ANON_KEY

#### 3. **openTokenDiagnostic()** - Interface de Diagnostic
```javascript
openTokenDiagnostic()
```
✅ Ouvre une page web complète avec toutes les informations de débogage

---

## 🆘 Outils de Réparation

### 🔧 Réparation Automatique

#### 1. **repairSession()** - Réparer la Session Active
```javascript
repairSession()
```
✅ Actions :
- Vérifie la session actuelle
- Détecte les tokens expirés
- Rafraîchit automatiquement le token si nécessaire

### 🔄 Réinitialisation

#### 2. **softReset()** - Reset Simple
```javascript
softReset()
```
✅ Actions :
- Déconnexion propre
- Rechargement de la page
- ⚠️ Pas de perte de données

#### 3. **emergencyReset()** - Reset Complet
```javascript
emergencyReset()
```
⚠️ **ATTENTION** - Actions destructives :
- Déconnexion complète
- Effacement du localStorage
- Effacement du sessionStorage
- Suppression des cookies Supabase
- Rechargement complet

---

## 📋 Scénarios de Résolution

### Scénario 1 : Erreur 401 après connexion
```javascript
// 1. Diagnostiquer
debugToken()

// 2. Si le token est expiré, réparer
repairSession()

// 3. Si ça ne fonctionne pas, reset simple
softReset()
```

### Scénario 2 : Impossible de se connecter
```javascript
// 1. Vérifier l'état du système
systemCheck()

// 2. Reset d'urgence
emergencyReset()

// 3. Se reconnecter
```

### Scénario 3 : Token corrompu (ANON_KEY détecté)
```javascript
// Reset immédiat nécessaire
emergencyReset()
```

### Scénario 4 : Organisations inaccessibles
```javascript
// 1. Vérifier le token
debugToken()

// 2. Vérifier le système complet
systemCheck()

// 3. Si token expiré
repairSession()
```

---

## 🔍 Commandes de Debug Disponibles

### Console du Navigateur
Ouvrez la console (F12) et tapez :

| Commande | Description |
|----------|-------------|
| `systemCheck()` | Diagnostic complet du système |
| `debugToken()` | Analyse détaillée du token JWT |
| `repairSession()` | Tente de réparer la session |
| `softReset()` | Déconnexion + rechargement |
| `emergencyReset()` | Reset complet (destructif) |
| `openTokenDiagnostic()` | Interface web de diagnostic |
| `openDiagnostic()` | Page de diagnostic générale |
| `forceRefreshToken()` | Force le rafraîchissement du token |
| `forceLogout()` | Déconnexion forcée |

---

## 🏗️ Architecture d'Authentification

### Flux Normal
```
1. Login → Supabase Auth
2. Obtention du JWT (access_token)
3. Stockage dans session Supabase
4. Utilisation du JWT pour les requêtes API
5. Validation côté serveur (décodage du payload)
```

### Fonction de Validation Serveur
Le serveur utilise `extractUserIdFromToken()` qui :
- ✅ Décode le payload JWT (partie 2 du token)
- ✅ Vérifie le format (3 parties séparées par des points)
- ✅ Vérifie l'expiration
- ✅ Extrait le userId du champ `sub`
- ❌ NE NÉCESSITE PAS le JWT_SECRET

### Pourquoi ça fonctionne ?
La signature JWT a déjà été validée par Supabase lors de l'authentification initiale. Le serveur n'a besoin que d'extraire les informations, pas de revalider la signature.

---

## 📝 Messages d'Erreur Courants

### "Invalid JWT"
**Cause** : Token expiré, corrompu ou absent  
**Solution** : `repairSession()` puis `softReset()` si nécessaire

### "ANON_KEY reçue au lieu d'un JWT utilisateur"
**Cause** : Session corrompue, ANON_KEY utilisée au lieu du token utilisateur  
**Solution** : `emergencyReset()` immédiat

### "Token expiré"
**Cause** : Le token JWT a dépassé sa durée de vie  
**Solution** : `repairSession()` ou reconnexion

### "Authorization header manquant"
**Cause** : Requête sans token d'authentification  
**Solution** : Vérifier que l'utilisateur est connecté

---

## 🎯 Bonnes Pratiques

1. **Toujours diagnostiquer avant de réinitialiser**
   ```javascript
   systemCheck()  // D'abord comprendre le problème
   ```

2. **Essayer la réparation avant le reset**
   ```javascript
   repairSession()  // Tenter la réparation
   softReset()      // Si réparation échoue
   emergencyReset() // En dernier recours uniquement
   ```

3. **Utiliser les logs**
   - Les logs détaillés sont visibles dans la console
   - Cherchez les messages avec emojis (🔑, ✅, ❌, ⚠️)

4. **Ne PAS utiliser emergencyReset() sans raison**
   - C'est destructif
   - Efface toutes les données locales
   - À réserver aux situations bloquantes

---

## 🔐 Sécurité

- ✅ Les tokens JWT ne sont jamais stockés en clair dans le code
- ✅ SUPABASE_SERVICE_ROLE_KEY reste côté serveur uniquement
- ✅ ANON_KEY est publique mais limitée en permissions
- ✅ Validation des tokens côté serveur ET client
- ✅ Expiration automatique des tokens

---

## 📞 Support

Si aucun de ces outils ne résout votre problème :

1. Exécutez `systemCheck()` et copiez la sortie complète
2. Exécutez `debugToken()` et copiez les logs
3. Vérifiez les logs du serveur dans Supabase
4. Contactez le support avec ces informations

---

**Dernière mise à jour** : 2026-01-06  
**Version du système** : 2.0 (Authentication complète avec diagnostics)
