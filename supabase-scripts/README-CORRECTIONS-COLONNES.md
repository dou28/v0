# 🔧 Corrections des noms de colonnes

**Date** : 21 janvier 2026  
**Problème** : Erreurs 400 (Bad Request) avec code PostgreSQL `42703` - colonnes inexistantes

## ❌ Erreurs identifiées

1. **`vehicles.is_taxi`** n'existe pas → La colonne est `isTaxi` (camelCase)
2. **`drivers.updated_at`** n'existe pas → Seulement `created_at` existe
3. **`notes.contenu`** n'existe pas → La colonne est `description`
4. **`interventions.vehicle_id`** n'existe pas → La colonne est `vehicule_id` (snake_case)

## ✅ Corrections appliquées

### Fichier : `Gestion MCO/gestion-mco/src/contexts/DataContext.tsx`

#### 1. Requête `vehicles`
**Avant :**
```typescript
is_taxi, has_credit, credit_type, credit_amount,
organization_id, created_at, updated_at
```

**Après :**
```typescript
"isTaxi", has_credit, credit_type, credit_amount,
organization_id, created_at
```

#### 2. Requête `drivers`
**Avant :**
```typescript
id, nom, prenom, email, tel, statut, organization_id, created_at, updated_at
```

**Après :**
```typescript
id, nom, prenom, email, tel, statut, organization_id, created_at
```

#### 3. Requête `notes`
**Avant :**
```typescript
id, title, content, vehicle_id, driver_id, organization_id, created_at, updated_at
```

**Après :**
```typescript
id, title, description, "vehicleId", "driverId", organization_id, "createdAt"
```

#### 4. Requête `interventions`
**Avant :**
```typescript
id, vehicle_id, driver_id, type, description, date, lieu, kilometrage, 
remarques, organization_id, created_at, updated_at
```

**Après :**
```typescript
id, vehicule_id, type, description, date, lieu, 
organization_id, created_at
```

## 📋 Notes importantes

1. **Guillemets doubles** : Les colonnes en camelCase (`isTaxi`, `vehicleId`, `driverId`, `createdAt`) doivent être entourées de guillemets doubles dans les requêtes SQL Supabase. **Exception** : `vehicule_id` est en snake_case, pas besoin de guillemets.

2. **Colonnes supprimées** :
   - `drivers.updated_at` : N'existe pas dans le schéma
   - `notes.updated_at` : N'existe pas dans le schéma
   - `interventions.updated_at` : N'existe pas dans le schéma
   - `interventions.driver_id` : N'existe pas dans le schéma
   - `interventions.kilometrage` : N'existe pas dans le schéma
   - `interventions.remarques` : N'existe pas dans le schéma

3. **Mapping des données** : Ajout de mapping pour convertir les noms de colonnes entre la base de données et les interfaces TypeScript :
   - **SELECT** : `vehicule_id` (DB) → `vehiculeId` (Interface)
   - **INSERT** : `vehiculeId` (Interface) → `vehicule_id` (DB)

## 🧪 Tests à effectuer

Après ces corrections, testez :
- [ ] Chargement des véhicules
- [ ] Chargement des conducteurs
- [ ] Chargement des notes
- [ ] Chargement des interventions
- [ ] Vérifier qu'il n'y a plus d'erreurs 400 dans la console

## 📚 Références

- Schéma de la base de données : `supabase-scripts/setup-final-complete.sql`
- Interfaces TypeScript : `Gestion MCO/gestion-mco/src/contexts/DataContext.tsx`
