# 🔐 Intégration Gestion d'Accès aux Entreprises

## 📋 Vue d'Ensemble

Ce document explique comment **connecter les vrais utilisateurs** créés via `UserManagement` avec le système de gestion d'accès aux entreprises dans `CompanyAccessManager`.

---

## 🎯 Objectif

Actuellement :
- ✅ `UserManagement.tsx` : Gère les **vrais utilisateurs** Supabase
- ⚠️ `CompanyAccessManager.tsx` : Utilise encore des **données mockées**

**Prochaine étape** : Faire le lien entre les deux !

---

## 🔄 Comment ça Fonctionne

### Architecture Actuelle

```
┌─────────────────────┐
│  UserManagement     │
│  (Vrais utilisateurs│
│   de Supabase)      │
└──────────┬──────────┘
           │
           │  (À CONNECTER)
           │
           ▼
┌─────────────────────┐
│ CompanyAccessManager│
│  (Données mockées)  │
└─────────────────────┘
```

### Architecture Cible

```
┌─────────────────────┐
│  Supabase Auth      │
│  + user_profiles    │
└──────────┬──────────┘
           │
           ├──────────────────┐
           │                  │
           ▼                  ▼
┌──────────────────┐  ┌──────────────────┐
│ UserManagement   │  │CompanyAccessMgr  │
│                  │  │                  │
│ - Créer users    │  │ - Assigner accès │
│ - Modifier users │  │ - Gérer rôles    │
│ - Supprimer users│  │ - Voir historique│
└──────────────────┘  └──────────────────┘
```

---

## 🛠️ Prochaines Modifications Nécessaires

### 1. Créer une Table `organization_members`

Cette table fera le lien entre utilisateurs et entreprises :

```sql
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('creator', 'admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);
```

### 2. Routes API à Créer

Dans `/supabase/functions/server/index.tsx` :

#### A. Ajouter un utilisateur à une entreprise
```typescript
POST /make-server-9031a145/organizations/:orgId/members
Body: {
  userId: "uuid-de-l-utilisateur",
  role: "member" | "admin" | "creator"
}
```

#### B. Lister les membres d'une entreprise
```typescript
GET /make-server-9031a145/organizations/:orgId/members
Response: [
  {
    id: "uuid",
    userId: "uuid",
    name: "Jean Dupont",
    email: "jean@test.com",
    role: "member",
    isOnline: true,
    lastSeen: "2026-01-05T..."
  }
]
```

#### C. Modifier le rôle d'un membre
```typescript
PUT /make-server-9031a145/organizations/:orgId/members/:userId
Body: {
  role: "admin"
}
```

#### D. Retirer un membre d'une entreprise
```typescript
DELETE /make-server-9031a145/organizations/:orgId/members/:userId
```

### 3. Modifier CompanyAccessManager.tsx

Remplacer les données mockées par des appels API :

```typescript
const [users, setUsers] = useState<User[]>([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  loadOrganizationMembers();
}, [companyId]);

const loadOrganizationMembers = async () => {
  const response = await fetch(
    `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/organizations/${companyId}/members`,
    {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
      },
    }
  );
  const data = await response.json();
  setUsers(data.members);
};
```

---

## 🎨 Workflow Utilisateur Final

### Scénario 1 : Ajouter un Nouvel Employé

1. **Admin** va dans `UserManagement`
2. Clique sur **"Nouvel utilisateur"**
3. Remplit le formulaire :
   - Nom : Jean Dupont
   - Email : jean@entreprise.com
   - Mot de passe : MotDePasseSécurisé123
   - Rôle : Utilisateur
4. ✅ L'utilisateur est créé dans Supabase

5. **Admin** va dans une entreprise (ex: "Transport Express")
6. Ouvre **"Gestion des accès"**
7. Clique sur **"Ajouter un utilisateur"**
8. Sélectionne **Jean Dupont** dans une liste déroulante (liste de TOUS les utilisateurs)
9. Choisit le rôle dans cette entreprise : **Membre**
10. ✅ Jean a maintenant accès à cette entreprise

### Scénario 2 : Utilisateur Multi-Entreprises

Un même utilisateur peut avoir accès à plusieurs entreprises :

```
Jean Dupont
├── Transport Express (Membre)
├── Garage Martin (Admin)
└── Taxi Parisien (Membre)
```

À la connexion :
1. Jean se connecte avec `jean@entreprise.com`
2. Il voit l'écran **"Sélection d'entreprise"** avec 3 cartes
3. Il choisit "Garage Martin"
4. Il accède au dashboard avec des droits **Admin** (spécifiques à cette entreprise)

---

## 📊 Structure de Données Recommandée

### user_profiles (existant)
```typescript
{
  id: "uuid",           // ID de auth.users
  name: "Jean Dupont",
  is_online: true,
  last_seen: "2026-01-05T10:30:00Z",
  avatar_url?: "https://...",
}
```

### organization_members (à créer)
```typescript
{
  id: "uuid",
  organization_id: "uuid",  // Quelle entreprise
  user_id: "uuid",          // Quel utilisateur
  role: "member",           // Son rôle dans CETTE entreprise
  created_at: "2026-01-05",
  updated_at: "2026-01-05"
}
```

### organizations (existant)
```typescript
{
  id: "uuid",
  name: "Transport Express",
  type: "fleet",
  creator_id: "uuid",       // Créateur de l'entreprise
  // ...
}
```

---

## 🔒 Sécurité et Permissions

### RLS (Row Level Security) Policies

#### organization_members
```sql
-- Les utilisateurs peuvent voir leurs propres memberships
CREATE POLICY "Users can view their memberships"
ON organization_members FOR SELECT
USING (auth.uid() = user_id);

-- Les admins d'une org peuvent voir tous les membres
CREATE POLICY "Admins can view all members"
ON organization_members FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = organization_members.organization_id
    AND user_id = auth.uid()
    AND role IN ('admin', 'creator')
  )
);

-- Seuls les admins/creators peuvent ajouter des membres
CREATE POLICY "Only admins can add members"
ON organization_members FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = organization_members.organization_id
    AND user_id = auth.uid()
    AND role IN ('admin', 'creator')
  )
);
```

---

## 🚀 Plan d'Implémentation

### Phase 1 : ✅ TERMINÉ
- ✅ Création de vrais utilisateurs (UserManagement)
- ✅ API backend pour gérer les utilisateurs
- ✅ Persistance dans Supabase

### Phase 2 : 🔄 EN COURS
- ⬜ Créer la table `organization_members`
- ⬜ Ajouter les routes API pour gérer les membres
- ⬜ Modifier `CompanyAccessManager` pour utiliser les vrais utilisateurs

### Phase 3 : 📅 À VENIR
- ⬜ Système d'invitation par email
- ⬜ Gestion des permissions granulaires
- ⬜ Historique des modifications d'accès
- ⬜ Notifications de changement de rôle

---

## 💡 Avantages du Nouveau Système

### Avant ❌
- Données mockées qui disparaissent
- Pas de vraie authentification
- Impossible de tester le multi-entreprise
- Faux utilisateurs dans les listes

### Après ✅
- Vrais utilisateurs Supabase
- Authentification réelle
- Multi-entreprise fonctionnel
- Données persistantes
- Historique complet
- Sécurité RLS

---

## 📝 Notes pour le Développement

1. **UserManagement** est maintenant la **source de vérité** pour les utilisateurs
2. **CompanyAccessManager** gère **uniquement les accès** aux entreprises
3. Un utilisateur existe **une seule fois** mais peut avoir **plusieurs accès**
4. Le rôle est **spécifique à chaque entreprise**

---

## 🎯 Résumé

```
CRÉATION D'UTILISATEUR
UserManagement → Supabase Auth → user_profiles

ATTRIBUTION D'ACCÈS
CompanyAccessManager → organization_members → Lien user ↔ org

CONNEXION
Login → Vérif Supabase → Liste des orgs accessibles → Dashboard
```

---

**Prochaine action recommandée :**
1. Créez vos 2 utilisateurs de test dans UserManagement
2. Ensuite, nous pourrons connecter CompanyAccessManager pour leur donner accès aux entreprises

---

**Créé le : 05 janvier 2026**  
**Dernière mise à jour : 05 janvier 2026**
