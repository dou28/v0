# 🔍 Rapport d'Audit - Cohérence Base de Données

**Date :** 09 janvier 2026  
**Projet :** Gestion MCO - Système de Gestion de Flotte  
**Analyse :** Comparaison entre le code source et le schéma Supabase

---

## ⚠️ PROBLÈMES CRITIQUES DÉTECTÉS

### 🔴 Tables Manquantes (Utilisées dans le Code mais Absentes de la BDD)

| Table | Utilisations | Fichiers Affectés | Gravité |
|-------|-------------|-------------------|---------|
| **`activity_history`** | 7 occurrences | 5 fichiers | 🔴 **CRITIQUE** |
| **`user_profiles`** | 28 occurrences | 7 fichiers | 🔴 **CRITIQUE** |
| **`driver_assignments`** | 2 occurrences | DataContext.tsx | 🟠 **MAJEUR** |
| **`invoices`** | 2 occurrences | InvoicingManager.tsx | 🟠 **MAJEUR** |
| **`invoice_items`** | 1 occurrence | InvoicingManager.tsx | 🟠 **MAJEUR** |
| **`kv_store_9031a145`** | 7 occurrences | kv_store.tsx | 🟡 **MINEUR** |
| **`profiles`** | 1 occurrence | SystemHealthIndicator.tsx | 🟡 **MINEUR** |

---

## 📋 Détails des Tables Manquantes

### 1. 🔴 **`activity_history`** - CRITIQUE

**Impact :** Historique des actions, système d'audit, monitoring

**Fichiers affectés :**
- `AdminDashboard.tsx` (ligne 113)
- `SystemMonitoring.tsx` (3 occurrences - lignes 50, 60, 81)
- `HistoryManager.tsx` (ligne 79)
- `AuditLogs.tsx` (ligne 64)
- `AdminHistory.tsx` (ligne 60)

**Colonnes utilisées dans le code :**
```typescript
interface ActivityHistory {
  id: string;
  organization_id?: string;
  action: 'add' | 'edit' | 'delete';
  target_type: 'user' | 'organization' | 'vehicle' | 'driver' | 'client' | 'invoice' | 'document' | 'work_order';
  target_id?: string;
  target_name: string;
  details: string;
  previous_data?: any;
  new_data?: any;
  performed_by: string;
  performed_by_name: string;
  timestamp: string;
  ip_address?: string;
  user_agent?: string;
}
```

**Requêtes utilisées :**
```typescript
// AdminDashboard.tsx
.from('activity_history')
.select('*')
.eq('organization_id', companyId)
.order('timestamp', { ascending: false })
.limit(10)

// SystemMonitoring.tsx
.from('activity_history')
.select('*')
.gte('timestamp', oneDayAgo.toISOString())
.order('timestamp', { ascending: false })

// HistoryManager.tsx
.from('activity_history')
.select('*')
.order('timestamp', { ascending: false })
.limit(500)
```

**Action requise :** ✅ Créer la table `activity_history` avec toutes les colonnes

---

### 2. 🔴 **`user_profiles`** - CRITIQUE

**Impact :** Gestion des utilisateurs, authentification, profils, thèmes

**Fichiers affectés :**
- `App.tsx` (3 occurrences)
- `AdminDashboard.tsx` (2 occurrences)
- `UserManagement.tsx` (12 occurrences)
- `RoleDebugger.tsx` (2 occurrences)
- `MyAccount.tsx` (3 occurrences)
- `checkRoles.ts` (5 occurrences)
- `useTheme.ts` (1 occurrence)

**Colonnes utilisées dans le code :**
```typescript
interface UserProfile {
  id: string;
  name: string;
  email?: string;
  role?: string;
  avatar_url?: string;
  phone?: string;
  is_online: boolean;
  last_seen: string;
  theme?: 'light' | 'dark' | 'system';
  created_at?: string;
  updated_at?: string;
}
```

**Requêtes utilisées :**
```typescript
// App.tsx
.from('user_profiles')
.select('*')
.eq('id', user.id)
.single()

// UserManagement.tsx
.from('user_profiles')
.select('*')
.order('created_at', { ascending: false })

// useTheme.ts
.from('user_profiles')
.update({ theme: newTheme })
.eq('id', userId)
```

**Action requise :** ✅ Créer la table `user_profiles` avec toutes les colonnes

---

### 3. 🟠 **`driver_assignments`** - MAJEUR

**Impact :** Historique des assignations de chauffeurs aux véhicules

**Fichiers affectés :**
- `DataContext.tsx` (ligne 211)

**Requêtes utilisées :**
```typescript
supabase.from('driver_assignments')
  .select('*')
  .eq('organization_id', orgId)
  .order('assignment_date', { ascending: false })
```

**Colonnes probables :**
- `id` (uuid)
- `organization_id` (uuid)
- `driver_id` (uuid)
- `vehicle_id` (uuid)
- `assignment_date` (timestamp)
- `end_date` (timestamp, nullable)
- `created_at` (timestamp)

**Action requise :** ✅ Créer la table `driver_assignments`

---

### 4. 🟠 **`invoices`** et **`invoice_items`** - MAJEUR

**Impact :** Système de facturation

**Fichiers affectés :**
- `InvoicingManager.tsx`

**Structure utilisée :**
```typescript
interface Invoice {
  id: string;
  client_id: string;
  invoice_number: string;
  date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  notes?: string;
}
```

**Requêtes utilisées :**
```typescript
// Invoices
.from('invoices')
.select('*')
.eq('organization_id', organizationId)
.order('created_at', { ascending: false })

// Invoice Items
.from('invoice_items')
.insert(items)
```

**Action requise :** ✅ Créer les tables `invoices` et `invoice_items`

---

### 5. 🟡 **`kv_store_9031a145`** - MINEUR

**Impact :** Stockage clé-valeur pour les Edge Functions

**Fichier affecté :**
- `supabase/functions/server/kv_store.tsx`

**Usage :** Système de cache pour les fonctions Edge (backend uniquement)

**Action requise :** ⚠️ Créer la table si vous utilisez les Edge Functions

---

### 6. 🟡 **`profiles`** vs **`user_profiles`** - CONFUSION

**Impact :** Incohérence dans le nommage

**Problème détecté :**
- `SystemHealthIndicator.tsx` utilise `profiles`
- Tous les autres fichiers utilisent `user_profiles`

**Code problématique :**
```typescript
// SystemHealthIndicator.tsx ligne 38
const { error } = await supabase
  .from('profiles')  // ❌ Devrait être 'user_profiles'
  .select('count', { count: 'exact', head: true });
```

**Action requise :** ✅ Corriger `profiles` → `user_profiles` dans SystemHealthIndicator.tsx

---

## ✅ Tables Existantes et Correctes

Ces tables **existent** dans votre base de données et sont correctement utilisées :

| Table | Statut | Utilisations |
|-------|--------|--------------|
| `organizations` | ✅ OK | 23 occurrences |
| `organization_members` | ✅ OK | 17 occurrences |
| `vehicles` | ✅ OK | 27 occurrences |
| `drivers` | ✅ OK | 18 occurrences |
| `clients` | ✅ OK | 9 occurrences |
| `documents` | ✅ OK | 14 occurrences |
| `notes` | ✅ OK | 9 occurrences |
| `interventions` | ✅ OK | 10 occurrences |
| `trips` | ✅ OK | 1 occurrence |
| `security_alerts` | ✅ OK | 3 occurrences |
| `roles` | ✅ OK | 4 occurrences |
| `budget_settings` | ✅ OK | 5 occurrences |
| `expense_categories` | ✅ OK | 1 occurrence |
| `transactions` | ✅ OK | 5 occurrences |
| `client_vehicles` | ✅ OK | 5 occurrences |
| `organization_settings` | ✅ OK | 8 occurrences |
| `organization_stats` | ✅ OK | Présente dans le schéma |

---

## 🔧 Actions Correctives Prioritaires

### Priority 1 - CRITIQUE (À faire IMMÉDIATEMENT)

#### 1. Créer la table `user_profiles`

**Script SQL :**
```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'member',
  avatar_url TEXT,
  phone TEXT,
  is_online BOOLEAN DEFAULT false,
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour les requêtes fréquentes
CREATE INDEX idx_user_profiles_email ON user_profiles(email);
CREATE INDEX idx_user_profiles_last_seen ON user_profiles(last_seen);

-- RLS Policies
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Les utilisateurs peuvent voir tous les profils
CREATE POLICY "Users can view all profiles"
  ON user_profiles FOR SELECT
  USING (true);

-- Les utilisateurs peuvent mettre à jour leur propre profil
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);
```

#### 2. Créer la table `activity_history`

**Script SQL :**
```sql
CREATE TABLE activity_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('add', 'edit', 'delete')),
  target_type TEXT NOT NULL CHECK (target_type IN ('user', 'organization', 'vehicle', 'driver', 'client', 'invoice', 'document', 'work_order')),
  target_id UUID,
  target_name TEXT NOT NULL,
  details TEXT,
  previous_data JSONB,
  new_data JSONB,
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  performed_by_name TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT
);

-- Index pour les requêtes fréquentes
CREATE INDEX idx_activity_history_org ON activity_history(organization_id);
CREATE INDEX idx_activity_history_timestamp ON activity_history(timestamp DESC);
CREATE INDEX idx_activity_history_performed_by ON activity_history(performed_by);

-- RLS Policies
ALTER TABLE activity_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view activity in their organizations"
  ON activity_history FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );
```

### Priority 2 - MAJEUR

#### 3. Créer la table `driver_assignments`

**Script SQL :**
```sql
CREATE TABLE driver_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  assignment_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  end_date TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_driver_assignments_org ON driver_assignments(organization_id);
CREATE INDEX idx_driver_assignments_driver ON driver_assignments(driver_id);
CREATE INDEX idx_driver_assignments_vehicle ON driver_assignments(vehicle_id);
CREATE INDEX idx_driver_assignments_date ON driver_assignments(assignment_date DESC);

-- RLS
ALTER TABLE driver_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view assignments in their organizations"
  ON driver_assignments FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id 
      FROM organization_members 
      WHERE user_id = auth.uid()
    )
  );
```

#### 4. Créer les tables de facturation

**Script SQL :**
```sql
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'cancelled')),
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1,
  unit_price NUMERIC(10, 2) NOT NULL,
  total NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index
CREATE INDEX idx_invoices_org ON invoices(organization_id);
CREATE INDEX idx_invoices_client ON invoices(client_id);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);

-- RLS
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
```

### Priority 3 - MINEUR

#### 5. Corriger l'incohérence `profiles` vs `user_profiles`

**Fichier à modifier :** `src/components/SystemHealthIndicator.tsx`

**Ligne 38 :**
```typescript
// ❌ AVANT
const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });

// ✅ APRÈS
const { error } = await supabase.from('user_profiles').select('count', { count: 'exact', head: true });
```

---

## 📊 Statistiques de l'Audit

| Catégorie | Nombre |
|-----------|--------|
| **Tables analysées dans le code** | 24 |
| **Tables existantes dans la BDD** | 17 |
| **Tables manquantes** | 7 |
| **Incohérences détectées** | 1 |
| **Fichiers .tsx analysés** | 45+ |
| **Requêtes `.from()` trouvées** | 144 |

---

## 🎯 Résumé Exécutif

### Gravité du Problème : 🔴 CRITIQUE

**Impact sur l'application :**
- ❌ Les fonctionnalités d'**historique** et d'**audit** ne fonctionnent pas
- ❌ La gestion des **profils utilisateurs** est cassée
- ❌ Le système de **facturation** est non fonctionnel
- ❌ L'**assignation des chauffeurs** aux véhicules ne fonctionne pas

**Fonctionnalités affectées :**
1. Système d'audit et logs
2. Gestion des utilisateurs
3. Facturation clients
4. Historique des assignations
5. Monitoring système

### Recommandation Urgente

⚠️ **Exécutez immédiatement les scripts SQL pour créer les tables manquantes** avant de mettre l'application en production.

---

## 📝 Script SQL Complet

J'ai créé un script SQL complet dans `/supabase-scripts/create-missing-tables.sql` qui contient toutes les créations de tables manquantes.

**Pour l'exécuter :**
1. Ouvrez le SQL Editor dans Supabase
2. Copiez le contenu du script
3. Exécutez-le
4. Vérifiez les erreurs
5. Testez votre application

---

**Date de l'audit :** 09/01/2026  
**Prochaine action :** Créer les tables manquantes  
**Statut :** ⚠️ ACTION REQUISE
