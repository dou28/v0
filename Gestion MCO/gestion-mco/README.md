# 🚗 Gestion MCO - Système de Gestion de Flotte

[![Vercel Status](https://img.shields.io/badge/Vercel-Deployed-00C7B7?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)
[![Supabase Database](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![React Frontend](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Conformité](https://img.shields.io/badge/Conformité-95%25-10B981?style=for-the-badge)](./LOG_DIAGNOSTIC.md)
[![Sécurité](https://img.shields.io/badge/Sécurité-85%25-EF4444?style=for-the-badge)](./LOG_DIAGNOSTIC.md)

> Application moderne de gestion de flotte automobile multi-entreprises avec interface 3D immersive et design Glassmorphism.

---

## ✨ Caractéristiques Principales

- ✅ **Multi-entreprises** : Gestion de plusieurs organisations avec différents types
- ✅ **Authentification robuste** : JWT + Supabase Auth avec persistance de session
- ✅ **Interface 3D moderne** : Glassmorphism, animations fluides (Motion), effets visuels avancés
- ✅ **Gestion de rôles** : Creator, Admin, Member avec permissions granulaires
- ✅ **Documents** : Upload, visualisation et édition (PDF, Excel, Word)
- ✅ **Historique complet** : Traçabilité de toutes les actions avec restauration
- ✅ **Temps réel** : Notifications, statuts en ligne, mises à jour instantanées
- ✅ **Responsive** : Adaptable desktop/mobile avec menu hamburger

---

## 🚀 Démarrage Rapide

### Prérequis

- Node.js 18+ 
- npm ou yarn
- Compte Supabase

### Installation

```bash
# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

### Build de Production

```bash
# Build pour production
npm run build

# Prévisualiser le build
npm run preview
```

---

## 🛠️ Stack Technologique

### Frontend
- **React 18.3.1** - Bibliothèque UI
- **TypeScript** - Typage statique
- **Vite 6.3.5** - Build tool ultra-rapide
- **Motion** - Animations fluides
- **Tailwind CSS 4.1.18** - Framework CSS
- **Radix UI** - Composants accessibles
- **Lucide React** - Icônes modernes

### Backend & Services
- **Supabase** - Base de données PostgreSQL + Auth + Storage
- **Row Level Security (RLS)** - Sécurité au niveau des lignes
- **Edge Functions** - Fonctions serverless (optionnel)

### Déploiement
- **Vercel** - Hébergement et déploiement automatique
- **PWA Ready** - Application Progressive Web App

---

## 📁 Structure du Projet

```
gestion-mco/
├── src/
│   ├── components/        # Composants React
│   │   ├── ui/          # Composants UI réutilisables (50+)
│   │   └── admin/        # Composants admin
│   ├── services/         # Services de données (Règle 04)
│   │   ├── dataService.ts
│   │   ├── searchService.ts
│   │   └── diagnosticService.ts
│   ├── contexts/         # Contextes React
│   ├── hooks/            # Hooks personnalisés
│   ├── utils/            # Utilitaires
│   └── types/            # Types TypeScript
├── public/               # Assets statiques
│   └── favicon.svg       # Favicon Glassmorphism
├── docs/                 # Documentation complète
└── supabase-scripts/     # Scripts SQL Supabase
```

---

## 🎨 Design System

### Glassmorphism
- Effets de transparence avec `backdrop-blur`
- Dégradés modernes
- Ombres 3D (`shadow-3d-*`)

### Responsive
- Zones de clics minimum 44px (mobile)
- Menu hamburger sur petits écrans
- `scrollIntoView` pour éviter que le clavier cache les boutons

---

## 🔐 Authentification

L'application utilise Supabase Auth avec :
- JWT tokens
- Persistance de session
- Rôles utilisateurs (admin, manager, user, reader)
- Multi-organisations

---

## 📊 Base de Données

### Tables Principales
- `user_profiles` - Profils utilisateurs
- `organizations` - Organisations
- `organization_members` - Membres d'organisations
- `vehicles` - Véhicules
- `drivers` - Chauffeurs
- `clients` - Clients
- `notes` - Notes
- `interventions` - Interventions de maintenance
- `documents` - Documents
- `activity_history` - Historique des actions
- `security_alerts` - Alertes de sécurité

---

## 🧪 Tests & Diagnostic

### DiagnosticCenter

Le **DiagnosticCenter** (Menu Admin → Diagnostic) permet de :
- ✅ Tester la connexion Supabase
- ✅ Vérifier les sessions utilisateurs
- ✅ Détecter les récursions RLS
- ✅ Scanner toutes les pages
- ✅ Générer des scripts SQL de correction automatique
- ✅ Enregistrer les erreurs dans `LOG_DIAGNOSTIC.md`

### Logging Sécurisé

Tous les logs sont automatiquement sécurisés :
- **PII masquées** : Emails, tokens, mots de passe
- **Écriture automatique** : Erreurs enregistrées dans `LOG_DIAGNOSTIC.md`
- **Utilitaire** : `src/utils/secureLogger.ts`

### Validation des Données

- **Zod** : Validation stricte avant insertion/mise à jour
- **Schémas** : Véhicules et chauffeurs validés automatiquement
- **Erreurs explicites** : Messages détaillés en cas d'échec

---

## 🏗️ Architecture

### Système de Diagnostic & Validation

Le projet intègre un système complet de diagnostic et de validation pour garantir la qualité du code :

#### 🔍 Diagnostic Automatique (`LOG_DIAGNOSTIC.md`)

- **Logging sécurisé** : Tous les logs sont automatiquement masqués (emails, tokens, PII)
- **Écriture automatique** : Les erreurs sont enregistrées dans `LOG_DIAGNOSTIC.md` via localStorage
- **Utilitaire** : `src/utils/secureLogger.ts` - Fonctions `logError()`, `logWarning()`, `validateData()`

#### ✅ Validation Zod

- **Schémas de validation** : `src/utils/validation.ts`
  - `vehicleInsertSchema` / `vehicleUpdateSchema` : Validation complète des véhicules
  - `driverInsertSchema` / `driverUpdateSchema` : Validation complète des chauffeurs
- **Validation automatique** : Toutes les fonctions `create*` et `update*` valident les données avant insertion
- **Messages d'erreur explicites** : Retourne des erreurs détaillées en cas de validation échouée

#### ⚡ Cache & Performance

- **Cache 30 secondes** : `DataContext` utilise un cache simple pour éviter les re-téléchargements
- **Pagination** : Toutes les requêtes de listes limitées à 50 résultats avec support `page`/`offset`
- **Debounce** : Recherches avec délai de 300ms pour éviter la saturation

#### 📱 Support Mobile Native

- **Bouton retour Android** : Gestion via `useAndroidBackButton` hook (ferme les modales avant de quitter)
- **Haptic Feedback** : Vibrations légères sur validation réussie (`src/utils/haptics.ts`)
- **Compatibilité hybride** : Vérifications Electron/Web pour éviter les crashes sur Vercel

---

## 📝 Règles du Projet

Le projet suit 14 règles strictes définies dans `.cursor/rules/` (000 à 1300) :

- **000-core-architecture** : Standards de code, modularité, naming
- **100-supabase-expert** : Validation Zod, RLS, sélection optimisée
- **200-ui-ux-master** : Glassmorphism uniforme, accessibilité WCAG
- **300-diagnostic-agent** : Logging automatique dans LOG_DIAGNOSTIC.md
- **400-performance-data** : Cache SWR, pagination 50, debounce 300ms
- **500-mobile-native** : Haptic feedback, bouton retour Android, zones 44px
- **600-resilience** : Error boundaries, graceful degradation
- **700-typescript-strict** : Zéro `any`, null safety, exhaustive checks
- **800-project-janitor** : Suppression code mort, tri des imports
- **900-hybrid-build** : Vérifications Electron/Web, imports dynamiques
- **1000-state-persistence** : Hydration check, localStorage sync
- **1100-business-logic** : date-fns/dayjs, Intl.NumberFormat
- **1200-doc-as-code** : JSDoc, glossaire technique
- **1300-security-audit** : Masquage PII, sanitization XSS

**Score de conformité actuel : 95%** (voir `LOG_DIAGNOSTIC.md`)

---

## 🚀 Déploiement

### Vercel

Le projet est configuré pour Vercel avec :
- Build automatique
- Déploiement continu
- Variables d'environnement Supabase

### Variables d'Environnement

Créer un fichier `.env.local` :

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 📚 Documentation

Toute la documentation est disponible dans le dossier `/docs` :
- Guides de démarrage
- Guides utilisateurs
- Résolution de problèmes
- Architecture du projet

---

## 🤝 Contribution

1. Suivre les règles dans `.cursor/rules/`
2. Respecter la structure des dossiers (Règle 04)
3. Tester avec le DiagnosticCenter
4. Documenter les changements

---

## 📄 Licence

Propriétaire - Tous droits réservés

---

## 👥 Support

Pour toute question ou problème :
1. Consulter `/docs/TROUBLESHOOTING.md`
2. Utiliser le DiagnosticCenter
3. Vérifier `LOG_DIAGNOSTIC.md`

---

**Développé avec ❤️ pour la gestion de flotte moderne**
