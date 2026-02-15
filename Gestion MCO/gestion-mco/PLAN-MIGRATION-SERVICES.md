# 🚀 PLAN DE MIGRATION - SUPABASE → SERVICES/

## 📋 Vue d'ensemble

**Objectif** : Déplacer tous les appels Supabase des composants vers des services dédiés dans `src/services/supabase/`

**Durée estimée** : 2-3 jours de développement  
**Priorité** : HAUTE (améliore la maintenabilité)

---

## 🗂️ Structure cible

```
src/services/supabase/
├── planning.service.ts          # Planning & Dispatch
├── organizations.service.ts     # Organisations
├── users.service.ts             # Utilisateurs & profils
├── vehicles.service.ts          # Véhicules
├── drivers.service.ts           # Chauffeurs
├── clients.service.ts          # Clients
├── interventions.service.ts    # Interventions/Maintenance
└── index.ts                    # Exports centralisés
```

---

## 📊 Phase 1 : Planning Service (PRIORITÉ 1)

### Fichiers à migrer

1. `components/features/Planning/PlanningDispatch.tsx`
   - **Appels** : ~12 appels Supabase
   - **Tables** : `planning_recurrences`, `planning_courses`, `drivers`, `vehicles`

2. `components/features/Planning/PlanningCalendar.tsx`
   - **Appels** : ~5 appels
   - **Tables** : `planning_courses`, `planning_recurrences`

3. `components/features/Planning/ViviersList.tsx`
   - **Appels** : 3 appels
   - **Tables** : `planning_categories`, `planning_courses`

4. `components/features/Planning/RecurrencesList.tsx`
   - **Appels** : 1 appel
   - **Tables** : `planning_courses`

5. `components/features/Planning/VehicleUsageForm.tsx`
   - **Appels** : 6+ appels
   - **Tables** : `drivers`, `vehicles`

6. `components/features/Planning/AddDriverModal.tsx`
   - **Appels** : 2 appels
   - **Tables** : `user_profiles`, `drivers`

7. `components/features/Planning/ClientDetailsDrawer.tsx`
   - **Appels** : 3 appels
   - **Tables** : `clients`, `planning_courses`

### Service à créer : `planning.service.ts`

```typescript
import { supabase } from '@/lib/supabase';
import type { PlanningRecurrence, PlanningCourse } from '@/components/features/Planning/types';

export const planningService = {
  // ===== RÉCURRENCES =====
  async getRecurrences(organizationId: string): Promise<PlanningRecurrence[]> {
    const { data, error } = await supabase
      .from('planning_recurrences')
      .select('*')
      .eq('organization_id', organizationId);
    if (error) throw error;
    return data || [];
  },

  async createRecurrence(recurrence: Partial<PlanningRecurrence>): Promise<PlanningRecurrence> {
    const { data, error } = await supabase
      .from('planning_recurrences')
      .insert([recurrence])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateRecurrence(id: string, updates: Partial<PlanningRecurrence>): Promise<void> {
    const { error } = await supabase
      .from('planning_recurrences')
      .update(updates)
      .eq('id', id);
    if (error) throw error;
  },

  async deleteRecurrence(id: string): Promise<void> {
    const { error } = await supabase
      .from('planning_recurrences')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // ===== COURSES =====
  async getCourses(organizationId: string, filters?: any): Promise<PlanningCourse[]> {
    let query = supabase
      .from('planning_courses')
      .select(`
        *,
        planning_recurrences (*),
        clients (*),
        drivers (*),
        vehicles (*)
      `)
      .eq('organization_id', organizationId);
    
    // Appliquer les filtres si fournis
    if (filters?.driverId) query = query.eq('driver_id', filters.driverId);
    if (filters?.status) query = query.eq('status', filters.status);
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async createCourse(course: Partial<PlanningCourse>): Promise<PlanningCourse> {
    const { data, error } = await supabase
      .from('planning_courses')
      .insert([course])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateCourseStatus(recurrenceId: string, status: string): Promise<void> {
    const { error } = await supabase
      .from('planning_courses')
      .update({ status })
      .eq('recurrence_id', recurrenceId);
    if (error) throw error;
  },

  // ===== CATÉGORIES/VIVIERS =====
  async getCategories(organizationId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('planning_categories')
      .select('*')
      .eq('organization_id', organizationId)
      .order('order_index', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  // ===== DRIVERS (pour Planning) =====
  async getDriversForPlanning(organizationId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('organization_id', organizationId);
    if (error) throw error;
    return data || [];
  },

  async createDriverForPlanning(driver: any): Promise<any> {
    const { data, error } = await supabase
      .from('drivers')
      .insert([driver])
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
```

---

## 📊 Phase 2 : Organizations Service

### Fichiers à migrer

1. `App.tsx` (fonction `loadOrganizations`)
2. `components/OrganizationManagement.tsx`

### Service à créer : `organizations.service.ts`

```typescript
import { supabase } from '@/lib/supabase';

export const organizationsService = {
  async getUserOrganizations(userId: string) {
    const { data, error } = await supabase
      .from('organization_members')
      .select(`
        organization_id,
        role,
        organizations (
          id,
          name,
          type,
          status,
          is_deleted
        )
      `)
      .eq('user_id', userId);
    
    if (error) throw error;
    return data || [];
  },

  async createOrganization(org: any): Promise<any> {
    const { data, error } = await supabase
      .from('organizations')
      .insert([org])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateOrganization(id: string, updates: any): Promise<void> {
    const { error } = await supabase
      .from('organizations')
      .update(updates)
      .eq('id', id);
    if (error) throw error;
  },

  async deleteOrganization(id: string): Promise<void> {
    const { error } = await supabase
      .from('organizations')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },
};
```

---

## 📊 Phase 3 : Users Service

### Fichiers à migrer

1. `components/MyAccount.tsx`
2. `components/UserOrganizationsManager.tsx`
3. `hooks/useIsAdmin.ts` (peut rester tel quel, c'est un hook)

### Service à créer : `users.service.ts`

```typescript
import { supabase } from '@/lib/supabase';

export const usersService = {
  async getUserProfile(userId: string) {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data;
  },

  async updateUserProfile(userId: string, updates: any): Promise<void> {
    const { error } = await supabase
      .from('user_profiles')
      .update(updates)
      .eq('id', userId);
    if (error) throw error;
  },

  async getUserRole(userId: string): Promise<string> {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data?.role || 'user';
  },
};
```

---

## 📊 Phase 4 : Vehicles & Drivers Services

### Services à créer

- `vehicles.service.ts` : Toutes les opérations véhicules
- `drivers.service.ts` : Toutes les opérations chauffeurs
- `clients.service.ts` : Toutes les opérations clients
- `interventions.service.ts` : Toutes les opérations maintenance

---

## 🔄 Processus de migration

### Étape 1 : Créer le service
```bash
# Créer le fichier
touch src/services/supabase/planning.service.ts
```

### Étape 2 : Implémenter les méthodes
- Copier les requêtes Supabase du composant
- Les transformer en méthodes de service
- Ajouter la gestion d'erreurs

### Étape 3 : Mettre à jour le composant
```typescript
// AVANT
const { data } = await supabase
  .from('planning_recurrences')
  .select('*')
  .eq('organization_id', orgId);

// APRÈS
import { planningService } from '@/services/supabase/planning.service';
const data = await planningService.getRecurrences(orgId);
```

### Étape 4 : Tester
- Vérifier que tout fonctionne
- Tester les erreurs
- Vérifier les performances

### Étape 5 : Nettoyer
- Supprimer les imports `supabase` inutiles
- Supprimer les requêtes directes

---

## ✅ Checklist de migration

### Pour chaque composant :

- [ ] Identifier tous les appels `supabase.from()`
- [ ] Créer les méthodes correspondantes dans le service
- [ ] Remplacer les appels dans le composant
- [ ] Tester le composant
- [ ] Vérifier les erreurs
- [ ] Nettoyer les imports

---

## 🎯 Ordre de priorité recommandé

1. ✅ **Planning Service** (le plus utilisé, impact immédiat)
2. ✅ **Organizations Service** (utilisé partout)
3. ✅ **Users Service** (simple, bon pour commencer)
4. ✅ **Vehicles/Drivers Services** (moins critique)

---

## 📝 Notes importantes

- **Ne pas migrer** : Les hooks comme `useIsAdmin` (ils peuvent rester)
- **Garder** : Les appels dans `DataContext.tsx` (c'est déjà un contexte)
- **Prioriser** : Les composants avec beaucoup d'appels (>5)

---

**Date de création** : 24 janvier 2026  
**Statut** : Plan prêt pour implémentation
