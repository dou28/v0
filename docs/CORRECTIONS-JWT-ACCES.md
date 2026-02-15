# ✅ Corrections JWT et Gestion des Accès

## 🎯 Problèmes Résolus

### 1. Erreur 401 "Invalid JWT" persistante
**Problème :** Le token JWT expirait rapidement et n'était pas rafraîchi automatiquement.

**Solutions appliquées :**
- ✅ Ajout d'un rafraîchissement automatique de la session avant chaque appel API
- ✅ Utilisation de `supabase.auth.refreshSession()` dans tous les hooks et composants
- ✅ Récupération systématique d'un token frais via `supabase.auth.getSession()` au lieu de localStorage
- ✅ Vérification de l'expiration du token avec logging détaillé

### 2. Liaison directe Utilisateur → Organisation dans Supabase
**Problème :** Quand on donnait l'accès à un utilisateur, la liaison n'était pas créée automatiquement.

**Solutions appliquées :**
- ✅ Lors de la création d'une organisation, le créateur est automatiquement ajouté comme membre admin
- ✅ Le backend stocke les relations dans le KV store avec la clé `org_members:orgId`
- ✅ Quand on ajoute un membre via "Gérer l'accès", l'API crée immédiatement la liaison
- ✅ La route `/organizations/:orgId/members` (POST) lie directement l'utilisateur à l'organisation

## 📝 Fichiers Modifiés

### Frontend

#### `/hooks/useOrganizations.ts`
```typescript
// Avant : Récupération du token depuis localStorage
const accessToken = localStorage.getItem('supabase_access_token');

// Après : Rafraîchissement et récupération fraîche
const { data: refreshData } = await supabase.auth.refreshSession();
const { data: { session } } = await supabase.auth.getSession();
const accessToken = session?.access_token;
```

**Améliorations :**
- Rafraîchissement automatique de la session avant chaque appel
- Vérification de l'expiration du token avec logs détaillés
- Gestion d'erreur améliorée avec messages explicites

#### `/components/CompanyAccessManager_Simple.tsx`
**Améliorations :**
- Récupération d'un token frais dans toutes les fonctions (loadMembers, loadAllUsers, handleAddMember, etc.)
- Message de succès confirmant la liaison : `"${user.name} a été ajouté avec succès et lié à l'organisation dans Supabase"`
- Gestion des erreurs de session expirée

#### `/pages/DiagnosticPage.tsx`
**Nouvelles fonctionnalités :**
- Vérification du rafraîchissement de session
- Affichage de l'heure d'expiration et du temps restant
- Vérification si le token est expiré
- Section "Refresh Check" dans l'interface

### Backend

#### `/supabase/functions/server/index.tsx`
**Améliorations majeures :**

##### Route `POST /organizations/create`
```typescript
// Extraction de l'ID du créateur depuis le token JWT
const payload = JSON.parse(atob(accessToken.split('.')[1]));
const creatorUserId = payload.sub;

// Ajout automatique du créateur comme membre admin
if (creatorUserId) {
  const orgMembersKey = `org_members:${orgId}`;
  await kvStore.set(orgMembersKey, { 
    members: [{ 
      userId: creatorUserId, 
      role: 'admin',
      addedAt: new Date().toISOString()
    }] 
  });
}
```

##### Routes de gestion des membres
- `GET /organizations/:orgId/members` : Liste les membres d'une organisation
- `POST /organizations/:orgId/members` : Ajoute un membre (crée la liaison)
- `PATCH /organizations/:orgId/members/:userId` : Modifie le rôle d'un membre
- `DELETE /organizations/:orgId/members/:userId` : Retire un membre

**Structure de stockage :**
```typescript
// Clé dans KV Store
org_members:org_1234567890_abc123

// Valeur
{
  members: [
    { userId: "user-uuid-1", role: "admin", addedAt: "2026-01-06..." },
    { userId: "user-uuid-2", role: "member", addedAt: "2026-01-06..." },
    { userId: "user-uuid-3", role: "viewer", addedAt: "2026-01-06..." }
  ]
}
```

## 🚀 Comment Tester

### Test 1 : Vérifier le rafraîchissement de token
```javascript
// Dans la console navigateur
openDiagnostic()
```
Vous devriez voir :
- ✅ Refresh Check : success: true
- ✅ Token Decode Check : isExpired: false
- ✅ API Call Check : ok: true

### Test 2 : Créer une organisation
1. Se connecter avec un utilisateur
2. Créer une nouvelle organisation
3. L'utilisateur devrait automatiquement avoir accès à cette organisation
4. Dans la console serveur, vous verrez :
   ```
   👤 Creator user ID: [uuid]
   ➕ Adding creator as admin member of the organization
   ✅ Creator added as admin member
   ```

### Test 3 : Gérer les accès
1. Ouvrir une organisation
2. Aller dans "Gérer l'accès"
3. Cliquer sur "Donner accès"
4. Sélectionner un utilisateur et un rôle (Membre ou Lecteur)
5. Cliquer sur "Ajouter l'accès"
6. Message de succès : `"[Nom] a été ajouté avec succès et lié à l'organisation dans Supabase"`
7. L'utilisateur apparaît maintenant dans la liste des membres

### Test 4 : Vérifier la persistance
1. Ajouter un utilisateur à une organisation
2. Se déconnecter
3. Se connecter avec cet utilisateur
4. L'utilisateur devrait voir l'organisation dans sa liste

## 🔐 Sécurité

### Gestion des Tokens
- ✅ Les tokens ne sont plus stockés en localStorage
- ✅ Rafraîchissement automatique avant expiration
- ✅ Validation côté serveur avec vérification d'expiration
- ✅ Messages d'erreur détaillés pour le débogage

### Gestion des Accès
- ✅ Seuls les admins et créateurs peuvent gérer les accès
- ✅ Les membres sont stockés de manière sécurisée dans le KV store
- ✅ Validation des tokens JWT côté serveur pour toutes les opérations

## 📊 Logs de Débogage

### Frontend
```javascript
🔍 FETCHING ORGANIZATIONS - START
⚠️ Cannot refresh session: [erreur ou succès]
✅ Session refreshed successfully
📦 Session found: YES
🔑 Access token from session: FOUND
🕐 Token expiry: 2026-01-06T15:30:00.000Z
🕐 Time until expiry: 3600 seconds
✅ Organizations loaded from API: 2
```

### Backend
```javascript
📝 Creating organization...
👤 Creator user ID: abc-123-def-456
➕ Adding creator as admin member of the organization
✅ Creator added as admin member
✅ Organization created: org_1234567890_abc123
```

## 🎯 Résultat Final

**Avant :**
- ❌ Erreur 401 JWT régulière
- ❌ Pas de liaison automatique lors de la création d'organisation
- ❌ Ajout manuel nécessaire après création

**Après :**
- ✅ Token toujours valide grâce au rafraîchissement automatique
- ✅ Créateur automatiquement lié à son organisation
- ✅ Ajout d'utilisateurs crée immédiatement la liaison dans Supabase
- ✅ Diagnostic complet accessible via `openDiagnostic()`

## 🔄 Flux Complet

### Création d'Organisation
```
Utilisateur crée org → Backend extrait userId du JWT → Org créée dans KV
                    ↓
                org_members:orgId créé avec [{ userId, role: "admin" }]
                    ↓
                Utilisateur voit automatiquement son org
```

### Ajout de Membre
```
Admin clique "Donner accès" → Sélectionne utilisateur + rôle → POST /members
                    ↓
                Backend ajoute { userId, role } à org_members:orgId
                    ↓
                Membre voit maintenant l'org dans sa liste
```

## 💡 Commandes Utiles

### Console Navigateur
```javascript
// Ouvrir le diagnostic
openDiagnostic()

// Vérifier la session actuelle
const { data: { session } } = await supabase.auth.getSession()
console.log('Token expires at:', new Date(session.expires_at * 1000))
```

### Vérifier les Membres d'une Org (Console)
```javascript
// Remplacer orgId par l'ID réel
const orgId = "org_1234567890_abc123"
const token = "votre-token"

fetch(`https://[project-id].supabase.co/functions/v1/make-server-9031a145/organizations/${orgId}/members`, {
  headers: { Authorization: `Bearer ${token}` }
})
.then(r => r.json())
.then(console.log)
```

---

**Date de correction :** 6 janvier 2026
**Version :** 2.0 - JWT et Accès Corrigés
