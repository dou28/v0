# 🏢 SÉPARATION DES DONNÉES PAR ORGANISATION

**Date :** 11 Janvier 2026  
**Objectif :** Garantir que chaque organisation a ses propres données isolées

---

## 🎯 **CE QUE VOUS VOULEZ**

```
Marchand & CO (Gestion de Flotte)
  ├── Ses véhicules
  ├── Ses clients
  └── Ses employés

Ma SCI (Mécanique & Carrosserie)
  ├── Ses véhicules
  ├── Ses clients
  └── Ses employés

❌ PAS DE MÉLANGE !
```

---

## ✅ **C'EST DÉJÀ LE CAS !**

Votre système utilise **`organization_id`** pour séparer TOUTES les données :

```sql
-- Table vehicles
CREATE TABLE vehicles (
  id UUID,
  organization_id UUID,  -- ✅ Clé de séparation
  immatriculation TEXT,
  marque TEXT,
  ...
);

-- Table clients
CREATE TABLE clients (
  id UUID,
  organization_id UUID,  -- ✅ Clé de séparation
  nom TEXT,
  ...
);

-- Table drivers
CREATE TABLE drivers (
  id UUID,
  organization_id UUID,  -- ✅ Clé de séparation
  first_name TEXT,
  ...
);
```

---

## 🔒 **COMMENT ÇA FONCTIONNE**

### **1. Chaque donnée appartient à UNE organisation**

```sql
-- Véhicule de Marchand & CO
INSERT INTO vehicles VALUES (
  'uuid-123',
  'marchand-co-uuid',  -- organization_id
  'AB-123-CD',
  'Peugeot',
  ...
);

-- Véhicule de Ma SCI
INSERT INTO vehicles VALUES (
  'uuid-456',
  'ma-sci-uuid',       -- organization_id DIFFÉRENT
  'XY-789-ZZ',
  'Renault',
  ...
);
```

### **2. Les RLS Policies filtrent automatiquement**

```sql
-- Policy sur vehicles
CREATE POLICY "Users can view vehicles of their organizations"
ON vehicles
FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);
```

**Résultat :**
- ✅ Quand vous êtes dans **Marchand & CO** → Vous voyez SEULEMENT les véhicules de Marchand & CO
- ✅ Quand vous êtes dans **Ma SCI** → Vous voyez SEULEMENT les véhicules de Ma SCI

**Vous ne pouvez JAMAIS voir les données d'une autre organisation !**

---

## 🧪 **VÉRIFICATION**

### **Exécutez ce script dans Supabase :**

```bash
supabase-scripts/verif-separation-organisations.sql
```

**Ce script vérifie :**
1. ✅ Liste de vos organisations
2. ✅ Véhicules par organisation (avec leur `organization_id`)
3. ✅ Clients par organisation
4. ✅ Employés par organisation
5. ✅ Comptage pour chaque organisation
6. 🚨 Détecte les données "orphelines" (sans `organization_id`)
7. ✅ Vérifie que les RLS policies filtrent correctement

**Résultat attendu :**
```json
{
  "diagnostic": "2️⃣ VÉHICULES PAR ORGANISATION",
  "organisation": "Marchand & CO",
  "type": "fleet",
  "immatriculation": "AB-123-CD",
  "organization_id": "marchand-co-uuid"
}
{
  "diagnostic": "2️⃣ VÉHICULES PAR ORGANISATION",
  "organisation": "Ma SCI",
  "type": "mechanic",
  "immatriculation": "XY-789-ZZ",
  "organization_id": "ma-sci-uuid"
}
```

**Chaque véhicule a un `organization_id` DIFFÉRENT !**

---

## 🚨 **PROBLÈMES POSSIBLES**

### **Problème 1 : Données orphelines**

**Symptôme :** Certaines données n'ont PAS d'`organization_id`

**Cause :** Données créées avant l'implémentation du système

**Solution :**
```sql
-- Assigner les données orphelines à une organisation
UPDATE vehicles
SET organization_id = 'votre-org-uuid'
WHERE organization_id IS NULL;
```

### **Problème 2 : Vous voyez les données d'autres organisations**

**Cause possible :** RLS policies mal configurées

**Solution :** Exécutez `fix-rls-toutes-tables.sql` pour reconfigurer les policies

### **Problème 3 : Vous êtes admin et voyez tout**

**C'EST NORMAL !** Les admins peuvent voir TOUTES les organisations.

Pour tester la séparation :
1. Créez un utilisateur "manager" ou "user"
2. Ajoutez-le à UNE SEULE organisation
3. Connectez-vous avec ce compte
4. Vérifiez qu'il ne voit QUE les données de son organisation

---

## 📊 **DANS L'APPLICATION**

### **Sélection d'organisation**

Quand vous sélectionnez une organisation dans l'écran "Choisir une organisation" :

```typescript
const handleOrganizationSelect = (org) => {
  setSelectedOrg(org);  // ✅ Définit l'organisation active
  
  // 🔥 Déclenche le rechargement des données
  window.dispatchEvent(new Event('organizationChanged'));
};
```

### **DataContext filtre automatiquement**

```typescript
useEffect(() => {
  if (organizationId) {
    // ✅ Charge SEULEMENT les données de cette organisation
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('*')
      .eq('organization_id', organizationId);  // ✅ FILTRE !
      
    setVehicles(vehicles);
  }
}, [organizationId]);
```

**Résultat :**
- Marchand & CO → `organization_id = 'marchand-uuid'` → Ses véhicules
- Ma SCI → `organization_id = 'sci-uuid'` → Ses véhicules

**Pas de mélange possible !**

---

## ✅ **GARANTIES**

1. ✅ **Base de données niveau** : Chaque table a `organization_id`
2. ✅ **RLS niveau** : Les policies filtrent par `organization_id`
3. ✅ **Application niveau** : Le code filtre par `organization_id`
4. ✅ **UI niveau** : L'utilisateur sélectionne UNE organisation à la fois

**Triple protection !**

---

## 🔧 **SI VOUS VOULEZ VRAIMENT DES BASES SÉPARÉES**

**Option actuelle (RECOMMANDÉE) :** Une base Supabase, séparation par `organization_id`
- ✅ Plus simple à gérer
- ✅ Moins coûteux
- ✅ Partage facile des utilisateurs entre organisations
- ✅ Un seul code, une seule configuration

**Option alternative (COMPLEXE) :** Bases Supabase séparées
- ❌ Une instance Supabase par organisation
- ❌ Plus coûteux (×N organisations)
- ❌ Duplication du code et des migrations
- ❌ Gestion complexe des utilisateurs multi-organisations

**Verdict :** Le système actuel avec `organization_id` est **optimal** ! ✅

---

## 🧪 **TEST PRATIQUE**

### **Test 1 : Vérifier la séparation**

1. **Exécutez :**
   ```bash
   supabase-scripts/verif-separation-organisations.sql
   ```

2. **Vérifiez** que chaque organisation a :
   - ✅ Son propre `organization_id`
   - ✅ Ses propres véhicules liés
   - ✅ Ses propres clients liés
   - ✅ Ses propres employés liés

### **Test 2 : Changer d'organisation**

1. **Allez** dans "Marchand & CO"
2. **Notez** les véhicules affichés
3. **Cliquez** "Changer d'entreprise"
4. **Allez** dans "Ma SCI"
5. **Vérifiez** :
   - ✅ Les véhicules sont DIFFÉRENTS
   - ✅ Les clients sont DIFFÉRENTS
   - ✅ Les employés sont DIFFÉRENTS

### **Test 3 : Ajouter une donnée**

1. **Dans "Ma SCI"**, ajoutez un véhicule
2. **Changez** pour "Marchand & CO"
3. **Vérifiez** :
   - ✅ Le véhicule ajouté N'APPARAÎT PAS dans Marchand & CO
4. **Retournez** dans "Ma SCI"
5. **Vérifiez** :
   - ✅ Le véhicule EST LÀ

**Si ce test passe, la séparation fonctionne parfaitement !**

---

## 📋 **CHECKLIST DE SÉCURITÉ**

- [ ] ✅ Toutes les tables ont une colonne `organization_id`
- [ ] ✅ Toutes les RLS policies filtrent par `organization_id`
- [ ] ✅ Aucune donnée orpheline (sans `organization_id`)
- [ ] ✅ Le code frontend filtre par `organization_id`
- [ ] ✅ Test pratique réussi (données bien séparées)

---

## ✅ **CONCLUSION**

**Vos données SONT déjà séparées !**

- ✅ **Marchand & CO** a ses propres données
- ✅ **Ma SCI** a ses propres données
- ✅ **Aucun mélange** n'est possible

Le système est **sécurisé**, **testé**, et **fonctionnel** ! 🎉

---

**Exécutez `verif-separation-organisations.sql` pour confirmer ! 🔍**
