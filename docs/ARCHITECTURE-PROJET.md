# 🏗️ Architecture du Projet - Gestion de Flotte MCO

> **Dernière mise à jour :** 9 janvier 2026  
> **Statut :** ✅ Production Ready

---

## 📋 Table des Matières

1. [Vue d'ensemble](#-vue-densemble)
2. [Structure des dossiers](#-structure-des-dossiers)
3. [Stack technologique](#-stack-technologique)
4. [Architecture de l'application](#-architecture-de-lapplication)
5. [Modules et fonctionnalités](#-modules-et-fonctionnalités)
6. [Flux d'authentification](#-flux-dauthentification)
7. [Base de données](#-base-de-données)
8. [État d'avancement](#-état-davancement)

---

## 🎯 Vue d'ensemble

**Gestion MCO** est une application moderne de gestion de flotte automobile multi-entreprises avec une interface 3D immersive. Elle permet de gérer des véhicules, des chauffeurs, des clients, des factures et des documents pour différents types d'organisations (flottes, taxis, garages, etc.).

### Caractéristiques principales

- ✅ **Multi-entreprises** : Gestion de plusieurs organisations avec différents types
- ✅ **Authentification robuste** : JWT + Supabase Auth avec persistance de session
- ✅ **Interface 3D moderne** : Glassmorphism, animations fluides (Motion), effets visuels avancés
- ✅ **Gestion de rôles** : Creator, Admin, Member avec permissions granulaires
- ✅ **Documents** : Upload, visualisation et édition (PDF, Excel, Word)
- ✅ **Historique complet** : Traçabilité de toutes les actions avec restauration
- ✅ **Temps réel** : Notifications, statuts en ligne, mises à jour instantanées
- ✅ **Responsive** : Adaptable desktop/mobile avec menu hamburger

---

## 📁 Structure des dossiers

```
E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\
│
├── 📄 package.json                          # Root - Scripts de navigation
├── 📄 .cursorrules                          # Règles du projet
│
├── 📂 docs/                                 # 📚 DOCUMENTATION (71 fichiers .md)
│   ├── ARCHITECTURE-PROJET.md              # Ce fichier
│   ├── COMMENCEZ-ICI.md                    # Guide de démarrage
│   ├── INSTALLATION.md                     # Instructions d'installation
│   ├── README.md                           # Index de la documentation
│   ├── GUIDE-DEMARRAGE-RAPIDE.md           # Guide rapide
│   ├── ETAT-FINAL-APPLICATION.md           # État complet du projet
│   ├── RAPPORT_VERIFICATION_FINAL.md       # Rapport de vérification
│   ├── PHASE-2-ADMIN-COMPLETE.md           # Documentation admin
│   └── ... (64 autres fichiers)
│
├── 📂 supabase-scripts/                     # 🗄️ SCRIPTS SQL (51 fichiers)
│   ├── README.md                           # Guide d'utilisation des scripts
│   ├── schema_bdd.txt                      # Schéma complet de la BDD
│   ├── 01-schema-base.sql                  # Schéma de base
│   ├── 02-rls-policies.sql                 # Politiques RLS
│   ├── 03-triggers.sql                     # Triggers et fonctions
│   └── ... (48 autres fichiers)
│
└── 📂 Gestion MCO/gestion-mco/              # 🚀 APPLICATION PRINCIPALE
    ├── 📄 package.json                      # Dépendances React/Vite
    ├── 📄 vite.config.ts                    # Configuration Vite
    ├── 📄 tsconfig.json                     # Configuration TypeScript
    ├── 📄 vercel.json                       # Configuration Vercel
    ├── 📄 index.html                        # Point d'entrée HTML
    │
    ├── 📂 build/                            # Build de production
    │   ├── index.html
    │   └── assets/
    │
    ├── 📂 src/
    │   ├── 📄 main.tsx                      # Point d'entrée React
    │   ├── 📄 App.tsx                       # Composant racine (routing)
    │   ├── 📄 index.css                     # Styles globaux
    │   │
    │   ├── 📂 components/                   # 🧩 COMPOSANTS (127 fichiers .tsx)
    │   │   ├── LoginPage.tsx               # Page de connexion
    │   │   ├── SelectOrgPage.tsx           # Sélection d'organisation
    │   │   ├── Dashboard.tsx               # Dashboard principal
    │   │   ├── AdminDashboard.tsx          # Panneau d'administration
    │   │   ├── FirstUserSetup.tsx          # Configuration premier utilisateur
    │   │   │
    │   │   ├── VehiclesManager.tsx         # Gestion des véhicules
    │   │   ├── DriversManager.tsx          # Gestion des chauffeurs
    │   │   ├── ClientsManager.tsx          # Gestion des clients
    │   │   ├── DocumentsManager.tsx        # Gestion des documents
    │   │   ├── InvoicingManager.tsx        # Gestion de la facturation
    │   │   ├── MaintenanceManager.tsx      # Gestion de la maintenance
    │   │   ├── PlanningManager.tsx         # Gestion du planning
    │   │   │
    │   │   ├── UserManagement.tsx          # Admin - Utilisateurs
    │   │   ├── OrganizationManagement.tsx  # Admin - Organisations
    │   │   ├── AccessControlPanel.tsx      # Admin - Contrôle d'accès
    │   │   ├── AdminHistory.tsx            # Admin - Historique
    │   │   ├── SystemMonitoring.tsx        # Admin - Monitoring
    │   │   ├── AuditLogs.tsx               # Admin - Audit
    │   │   │
    │   │   ├── MyAccount.tsx               # Profil utilisateur
    │   │   ├── Settings.tsx                # Paramètres
    │   │   ├── ThemeToggle.tsx             # Changement de thème
    │   │   │
    │   │   ├── TaxiFleetDashboard.tsx      # Dashboard spécialisé Taxi
    │   │   ├── MechanicDashboard.tsx       # Dashboard spécialisé Garage
    │   │   ├── BudgetDashboard.tsx         # Dashboard spécialisé Budget
    │   │   ├── GarageDashboard.tsx         # Dashboard spécialisé Carrosserie
    │   │   │
    │   │   ├── AnimatedBackground.tsx      # Fond animé 3D
    │   │   ├── VortexBackground.tsx        # Effet vortex
    │   │   ├── Card3D.tsx                  # Cartes 3D
    │   │   ├── EnhancedButton.tsx          # Boutons animés
    │   │   │
    │   │   └── ui/                         # Composants UI (Radix UI)
    │   │       ├── button.tsx
    │   │       ├── input.tsx
    │   │       ├── dialog.tsx
    │   │       ├── dropdown-menu.tsx
    │   │       ├── tabs.tsx
    │   │       └── ... (50+ composants)
    │   │
    │   ├── 📂 contexts/                     # ⚛️ CONTEXTES REACT
    │   │   ├── DataContext.tsx             # Contexte de données
    │   │   ├── ActivityContext.tsx         # Contexte d'activité
    │   │   ├── DataProviderWithActivity.tsx # Provider combiné
    │   │   └── HistoryContext.tsx          # Contexte d'historique
    │   │
    │   ├── 📂 hooks/                        # 🪝 HOOKS PERSONNALISÉS
    │   │   ├── useAuth.ts                  # Hook d'authentification
    │   │   ├── useOrganizations.ts         # Hook organisations
    │   │   ├── usePermissions.ts           # Hook permissions
    │   │   └── useTheme.ts                 # Hook thème
    │   │
    │   ├── 📂 utils/                        # 🛠️ UTILITAIRES
    │   │   ├── auth.ts                     # Helpers d'authentification
    │   │   ├── debug-helpers.ts            # Outils de debug
    │   │   ├── tokenDebug.ts               # Debug JWT
    │   │   ├── systemCheck.ts              # Vérification système
    │   │   ├── consoleWelcome.ts           # Message de bienvenue
    │   │   │
    │   │   └── supabase/
    │   │       ├── client.tsx              # 🔥 Client Supabase singleton
    │   │       ├── info.tsx                # Configuration Supabase
    │   │       └── checkRoles.ts           # Vérification des rôles
    │   │
    │   ├── 📂 lib/                          # 📚 BIBLIOTHÈQUES
    │   │   └── supabase.ts                 # Instance Supabase
    │   │
    │   ├── 📂 pages/                        # 📄 PAGES
    │   │   ├── DiagnosticPage.tsx          # Page de diagnostic
    │   │   └── TokenDiagnosticPage.tsx     # Diagnostic JWT
    │   │
    │   ├── 📂 styles/                       # 🎨 STYLES
    │   │   └── globals.css                 # Styles globaux
    │   │
    │   └── 📂 supabase/functions/           # ☁️ EDGE FUNCTIONS (pas utilisées)
    │       └── server/
    │           ├── index.tsx               # Serveur principal
    │           ├── kv_store.tsx            # KV Store
    │           └── r2_service.tsx          # Service R2
    │
    └── 📂 node_modules/                     # Dépendances npm
```

---

## 💻 Stack technologique

### Frontend

| Technologie | Version | Utilisation |
|-------------|---------|-------------|
| **React** | 18.3.1 | Framework UI principal |
| **TypeScript** | 5.9.3 | Typage statique |
| **Vite** | 6.3.5 | Build tool & dev server |
| **Tailwind CSS** | 4.1.18 | Framework CSS utilitaire |
| **Motion** | Latest | Animations et transitions |
| **Radix UI** | Latest | Composants UI accessibles |
| **Lucide React** | Latest | Icônes |
| **Recharts** | 2.15.2 | Graphiques et statistiques |
| **React Hook Form** | 7.55.0 | Gestion de formulaires |
| **Sonner** | 2.0.3 | Notifications toast |
| **XLSX** | Latest | Import/Export Excel |
| **Leaflet** | 1.9.4 | Cartes interactives |

### Backend & Infrastructure

| Service | Utilisation |
|---------|-------------|
| **Supabase** | Base de données PostgreSQL + Auth + Storage |
| **Cloudflare R2** | Stockage de fichiers (S3-compatible) |
| **Vercel** | Hébergement et déploiement |

### Base de données

- **PostgreSQL** (via Supabase)
- **Row Level Security (RLS)** activé sur toutes les tables
- **Triggers** pour l'historisation et les mises à jour automatiques
- **Indexes** optimisés pour les performances

---

## 🏗️ Architecture de l'application

### Flux de navigation principal

```mermaid
graph TD
    A[Démarrage App] --> B{Admin existe?}
    B -->|Non| C[FirstUserSetup]
    B -->|Oui| D{Session active?}
    D -->|Non| E[LoginPage]
    D -->|Oui| F[SelectOrgPage]
    C --> E
    E --> F
    F --> G{Type d'organisation}
    G -->|Fleet/Multi| H[Dashboard]
    G -->|Taxi| I[TaxiFleetDashboard]
    G -->|Mechanic| J[MechanicDashboard]
    G -->|Budget| K[BudgetDashboard]
    G -->|Garage| L[GarageDashboard]
```

### Architecture en couches

```
┌─────────────────────────────────────────────┐
│           INTERFACE UTILISATEUR              │
│  (Components, Pages, Styles, Animations)    │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│          GESTION D'ÉTAT & LOGIQUE           │
│    (Contexts, Hooks, Utils, Auth Logic)     │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│          COUCHE D'ACCÈS AUX DONNÉES         │
│      (Supabase Client, API Calls, RLS)      │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│              BASE DE DONNÉES                │
│   (PostgreSQL, Storage, Auth, Triggers)     │
└─────────────────────────────────────────────┘
```

### Composants principaux

#### 1. **App.tsx** - Routeur principal
- Gère le routing entre les différents écrans (`login`, `selectOrg`, `dashboard`, etc.)
- Maintient l'état global de l'application (user, selectedOrg, theme)
- Implémente `onAuthStateChange` pour la persistance de session
- Vérifie la session au démarrage

#### 2. **DataContext** - Gestion des données
- Charge et synchronise les données (véhicules, chauffeurs, etc.)
- Cache les données pour éviter les rechargements
- Gère les opérations CRUD

#### 3. **ActivityContext** - Historique
- Enregistre toutes les actions utilisateur
- Permet la restauration de données supprimées
- Affiche l'activité récente

#### 4. **Supabase Client** - Singleton
- Instance unique de Supabase
- Gestion de l'authentification
- Persistance de session dans localStorage
- Auto-refresh des tokens JWT

---

## 🎯 Modules et fonctionnalités

### ✅ 1. Authentification & Sécurité

| Fonctionnalité | Statut | Composant/Fichier |
|----------------|--------|-------------------|
| Connexion email/password | ✅ Terminé | `LoginPage.tsx` |
| Déconnexion | ✅ Terminé | `App.tsx`, `UserMenu.tsx` |
| Session persistante | ✅ Terminé | `App.tsx` (onAuthStateChange) |
| Auto-reconnexion | ✅ Terminé | `App.tsx` (useEffect checkSession) |
| Refresh automatique JWT | ✅ Terminé | `supabase/client.tsx` |
| Récupération mot de passe | ✅ Terminé | `LoginPage.tsx` (mailto) |
| Changement de mot de passe | 🚧 En cours | `MyAccount.tsx` (à finaliser) |
| Premier utilisateur (Setup) | ✅ Terminé | `FirstUserSetup.tsx` |
| Gestion des erreurs 401 | ✅ Terminé | `auth.ts`, hooks |
| Diagnostic JWT | ✅ Terminé | `TokenDiagnosticPage.tsx` |

### ✅ 2. Gestion des Utilisateurs

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Création d'utilisateurs (admin) | ✅ Terminé | `UserManagement.tsx` |
| Modification de profil | ✅ Terminé | `MyAccount.tsx` |
| Suppression d'utilisateurs | ✅ Terminé | `UserManagement.tsx` |
| Gestion des rôles | ✅ Terminé | `AccessControlPanel.tsx` |
| Affectation aux organisations | ✅ Terminé | `CompanyAccessManager.tsx` |
| Statut en ligne | ✅ Terminé | `OnlineUsers.tsx` |
| Changement de thème | ✅ Terminé | `ThemeToggle.tsx` |

### ✅ 3. Gestion des Organisations

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Création d'organisations | ✅ Terminé | `OrganizationManagement.tsx` |
| Modification d'organisations | ✅ Terminé | `OrganizationManagement.tsx` |
| Suppression d'organisations | ✅ Terminé | `OrganizationManagement.tsx` |
| Types d'organisations | ✅ Terminé | `OrganizationTypeSelector.tsx` |
| Sélection d'organisation | ✅ Terminé | `SelectOrgPage.tsx` |
| Changement d'organisation | ✅ Terminé | `UserMenu.tsx` |
| Gestion des accès | ✅ Terminé | `CompanyAccessManager.tsx` |

### ✅ 4. Gestion des Véhicules

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Ajout de véhicules | ✅ Terminé | `VehiclesManager.tsx` |
| Modification de véhicules | ✅ Terminé | `VehiclesManager.tsx` |
| Suppression de véhicules | ✅ Terminé | `VehiclesManager.tsx` |
| Cartes 3D interactives | ✅ Terminé | `VehicleCard.tsx` |
| Recherche et filtres | ✅ Terminé | `Dashboard.tsx` |
| Assignation de chauffeurs | ✅ Terminé | `VehicleManagement.tsx` |
| Historique des véhicules | ✅ Terminé | `HistoryManager.tsx` |

### ✅ 5. Gestion des Chauffeurs

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Ajout de chauffeurs | ✅ Terminé | `DriversManager.tsx` |
| Modification de chauffeurs | ✅ Terminé | `DriversManager.tsx` |
| Suppression de chauffeurs | ✅ Terminé | `DriversManager.tsx` |
| Affectation aux véhicules | ✅ Terminé | `DriverManagement.tsx` |
| Cartes de profil | ✅ Terminé | `DriverCard.tsx` |
| Statut disponibilité | ✅ Terminé | `DriversManager.tsx` |

### ✅ 6. Documents & Fichiers

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Upload de documents | ✅ Terminé | `DocumentsManager.tsx` |
| Visualisation PDF | ✅ Terminé | `FileViewer.tsx` |
| Éditeur Excel intégré | ✅ Terminé | `ExcelEditor.tsx` |
| Viewer Excel simple | ✅ Terminé | `SimpleExcelViewer.tsx` |
| Gestion des catégories | ✅ Terminé | `CategoryEditor.tsx` |
| Stockage Cloudflare R2 | ✅ Terminé | Configuration .env |

### ✅ 7. Dashboard & Statistiques

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Vue d'ensemble | ✅ Terminé | `Dashboard.tsx` |
| Graphiques interactifs | ✅ Terminé | `DashboardChart.tsx` |
| Statistiques en temps réel | ✅ Terminé | `StatisticsManager.tsx` |
| Cartes 3D | ✅ Terminé | `Card3D.tsx` |
| Animations fluides | ✅ Terminé | Motion + CSS |
| Dashboard spécialisés | ✅ Terminé | Taxi, Mechanic, Budget, Garage |

### ✅ 8. Administration

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Panneau d'administration | ✅ Terminé | `AdminDashboard.tsx` |
| Gestion complète utilisateurs | ✅ Terminé | `UserManagement.tsx` |
| Gestion complète organisations | ✅ Terminé | `OrganizationManagement.tsx` |
| Contrôle d'accès | ✅ Terminé | `AccessControlPanel.tsx` |
| Historique complet | ✅ Terminé | `AdminHistory.tsx` |
| Monitoring système | ✅ Terminé | `SystemMonitoring.tsx` |
| Logs d'audit | ✅ Terminé | `AuditLogs.tsx` |

### ✅ 9. Autres Fonctionnalités

| Fonctionnalité | Statut | Composant |
|----------------|--------|-----------|
| Clients (pour garages) | ✅ Terminé | `ClientsManager.tsx` |
| Véhicules clients | ✅ Terminé | `ClientVehiclesManager.tsx` |
| Facturation | ✅ Terminé | `InvoicingManager.tsx` |
| Maintenance | ✅ Terminé | `MaintenanceManager.tsx` |
| Carrosserie | ✅ Terminé | `BodyworkManager.tsx` |
| Planning | ✅ Terminé | `PlanningManager.tsx` |
| Notes | ✅ Terminé | `NotesManager.tsx` |
| Carte de France interactive | ✅ Terminé | `InteractiveFranceMap.tsx` |
| Carte flottes taxi | ✅ Terminé | `TaxiFleetMap.tsx` |
| Notifications | ✅ Terminé | `NotificationsPanel.tsx` |
| Recherche globale | ✅ Terminé | `GlobalSearch.tsx` |

---

## 🔐 Flux d'authentification

### 1. Démarrage de l'application

```typescript
// App.tsx - useEffect au montage
1. Vérifier si un admin existe (GET /setup/check-admin)
   └─> Si non: afficher FirstUserSetup
   └─> Si oui: continuer

2. Vérifier session Supabase (supabase.auth.getSession())
   └─> Si session existe:
       ├─> Récupérer profil utilisateur (user_profiles)
       ├─> Vérifier organisations (my-organizations)
       └─> Rediriger vers SelectOrgPage ou Dashboard
   └─> Si pas de session:
       └─> Afficher LoginPage

3. S'abonner aux changements d'authentification (onAuthStateChange)
   └─> SIGNED_IN: charger profil + organisations
   └─> SIGNED_OUT: nettoyer état + rediriger login
   └─> TOKEN_REFRESHED: mettre à jour token dans localStorage
   └─> USER_UPDATED: recharger profil
```

### 2. Connexion utilisateur

```typescript
// LoginPage.tsx -> App.tsx handleLogin()
1. Appeler supabase.auth.signInWithPassword(email, password)
   └─> Récupérer JWT token + user.id

2. Récupérer profil depuis user_profiles (via Supabase direct)
   └─> Si profil manquant: déconnexion + erreur

3. Sauvegarder dans localStorage:
   ├─> accessToken
   └─> user (JSON)

4. Mettre à jour état React:
   ├─> setAccessToken()
   ├─> setUser()
   └─> setTheme()

5. Charger organisations (via useOrganizations hook)
   └─> Afficher SelectOrgPage
```

### 3. Persistance de session

```typescript
// Supabase Client Singleton - src/utils/supabase/client.tsx
createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: window.localStorage,     // Stockage dans localStorage
    autoRefreshToken: true,            // Refresh automatique
    persistSession: true,              // Persistance de session
    detectSessionInUrl: true           // Détection URL (email magic links)
  }
})

// App.tsx - onAuthStateChange
- Détecte automatiquement les changements de session
- Rafraîchit le token avant expiration
- Redirige vers login si session expirée
```

### 4. Gestion des erreurs 401

```typescript
// Intercepteur d'erreurs dans les hooks
if (response.status === 401) {
  console.error('❌ Token expiré ou invalide');
  await supabase.auth.signOut();
  // Redirection automatique vers login via onAuthStateChange
}
```

---

## 🗄️ Base de données

### Tables principales

| Table | Utilisation | RLS |
|-------|-------------|-----|
| `user_profiles` | Profils utilisateurs | ✅ |
| `organizations` | Entreprises/Organisations | ✅ |
| `user_organizations` | Relation users ↔ orgs + rôles | ✅ |
| `vehicles` | Véhicules de la flotte | ✅ |
| `drivers` | Chauffeurs | ✅ |
| `clients` | Clients (pour garages) | ✅ |
| `client_vehicles` | Véhicules clients | ✅ |
| `invoices` | Factures | ✅ |
| `invoice_items` | Lignes de factures | ✅ |
| `documents` | Documents uploadés | ✅ |
| `notes` | Notes et rappels | ✅ |
| `interventions` | Interventions de maintenance | ✅ |
| `history` | Historique complet des actions | ✅ |
| `roles` | Définition des rôles | ✅ |
| `permissions` | Permissions granulaires | ✅ |

### Politiques RLS (Row Level Security)

Toutes les tables ont des politiques RLS qui garantissent :
- Les utilisateurs ne voient que les données de leurs organisations
- Les admins ont accès complet à leur organisation
- Les creators ont accès à toutes les fonctionnalités admin
- Les members ont un accès en lecture seule (sauf exceptions)

### Triggers et fonctions

- `updated_at_trigger` : Met à jour `updated_at` automatiquement
- `set_user_online` : Marque l'utilisateur comme en ligne
- `log_history` : Enregistre les actions dans l'historique
- Indexes optimisés sur toutes les clés étrangères et champs fréquemment recherchés

---

## 📊 État d'avancement

### Fonctionnalités complètes ✅

- [x] **Authentification complète** (Login, Session, JWT, Persistance)
- [x] **Premier utilisateur** (Setup wizard)
- [x] **Gestion utilisateurs** (CRUD complet)
- [x] **Gestion organisations** (CRUD complet + types)
- [x] **Gestion véhicules** (CRUD complet + cartes 3D)
- [x] **Gestion chauffeurs** (CRUD complet + assignations)
- [x] **Gestion clients** (Pour garages)
- [x] **Documents** (Upload, viewer, édition Excel/Word/PDF)
- [x] **Facturation** (Création, modification, PDF)
- [x] **Dashboard** (5 types différents selon organisation)
- [x] **Administration** (Panneau complet avec 6 onglets)
- [x] **Historique** (Traçabilité complète + restauration)
- [x] **Monitoring** (Surveillance système temps réel)
- [x] **Thèmes** (Clair, Sombre, Système)
- [x] **Responsive** (Desktop + Mobile)
- [x] **Animations 3D** (Glassmorphism, Motion, Vortex)

### En cours de développement 🚧

- [ ] **Changement de mot de passe depuis profil** (composant créé, à finaliser)

### Améliorations futures 💡

- [ ] **Notifications push** (WebSocket ou Supabase Realtime)
- [ ] **Export Excel/PDF avancé** (Rapports personnalisés)
- [ ] **Intégration GPS** (Suivi temps réel des véhicules)
- [ ] **Application mobile** (React Native ou PWA)
- [ ] **Mode hors ligne** (Service Worker + IndexedDB)
- [ ] **Multilingue** (i18n)

---

## 🚀 Commandes rapides

```bash
# Installation
npm run install-all

# Développement
npm run dev

# Build de production
npm run build

# Preview du build
npm run preview

# Type checking
npm run type-check

# Nettoyage
npm run clean
```

---

## 📚 Documentation

- **Démarrage rapide** : `docs/COMMENCEZ-ICI.md`
- **Installation** : `docs/INSTALLATION.md`
- **Guide utilisateur** : `docs/GUIDE-DEMARRAGE-RAPIDE.md`
- **Guide admin** : `docs/GUIDE-DEPANNAGE-ADMIN.md`
- **État complet** : `docs/ETAT-FINAL-APPLICATION.md`
- **Base de données** : `supabase-scripts/README.md`
- **Index complet** : `docs/README.md`

---

## 🔧 Configuration requise

### Variables d'environnement

Créer un fichier `.env` dans `Gestion MCO/gestion-mco/` :

```env
# Supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Cloudflare R2 (optionnel)
VITE_R2_ACCESS_KEY_ID=YOUR_R2_ACCESS_KEY
VITE_R2_SECRET_ACCESS_KEY=YOUR_R2_SECRET
VITE_R2_BUCKET_NAME=YOUR_BUCKET_NAME
VITE_R2_ENDPOINT=YOUR_R2_ENDPOINT
```

### Prérequis

- Node.js 20.x ou supérieur
- npm 10.x ou supérieur
- Compte Supabase (gratuit)
- Compte Cloudflare (optionnel, pour R2)

---

## 👨‍💻 Développeur

**Duncan Cordier**  
📧 duncan.cordier1@gmail.com

---

## 📝 Notes

- ✅ Projet nettoyé et organisé (audit complet effectué)
- ✅ Code optimisé et documenté
- ✅ Sécurité renforcée (RLS + JWT + variables d'env)
- ✅ Performance optimisée (singleton Supabase, cache, indexes)
- ✅ Prêt pour la production

---

**Dernière vérification :** 9 janvier 2026 ✅
