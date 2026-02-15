# ⚡ ACTION IMMÉDIATE : SÉPARATION DES ORGANISATIONS

**Problème :** Vous voyez les données de "Marchand & CO" dans "Ma SCI"  
**Solution :** 3 étapes simples (5 minutes)

---

## 🎯 **ÉTAPE 1 : Configurer les RLS** (2 minutes)

**Exécutez dans Supabase SQL Editor :**
```bash
supabase-scripts/FIX-SEPARATION-COMPLETE.sql
```

**Ce que ça fait :**
- ✅ Vérifie que toutes les tables ont `organization_id`
- ✅ Nettoie et recrée toutes les RLS policies
- ✅ Garantit que chaque utilisateur ne voit QUE ses organisations

**Résultat attendu :**
```
✅ SÉPARATION CONFIGURÉE !
📋 Tables protégées :
   - vehicles (4 policies)
   - drivers (4 policies)
   - clients (4 policies)
```

---

## 🎯 **ÉTAPE 2 : Assigner vos données** (2 minutes)

Vos données existantes n'ont probablement PAS d'`organization_id`. Il faut les assigner !

### **A. Trouver l'ID de vos organisations**

```sql
SELECT id, name, type FROM organizations WHERE status = 'active';
```

**Exemple de résultat :**
```json
{
  "id": "abc-123-marchand",
  "name": "Marchand & CO",
  "type": "fleet"
}
{
  "id": "def-456-sci",
  "name": "Ma SCI",
  "type": "mechanic"
}
```

### **B. Assigner vos véhicules**

```sql
-- Assigner le véhicule actuel à Marchand & CO
UPDATE vehicles
SET organization_id = 'abc-123-marchand'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;
```

### **C. Assigner vos chauffeurs**

```sql
-- Assigner le chauffeur actuel à Marchand & CO
UPDATE drivers
SET organization_id = 'abc-123-marchand'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;
```

### **D. Assigner vos clients (si vous en avez)**

```sql
-- Assigner les clients à Marchand & CO
UPDATE clients
SET organization_id = 'abc-123-marchand'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;
```

---

## 🎯 **ÉTAPE 3 : Tester** (1 minute)

### **Test 1 : Vérifier dans la BDD**

```sql
SELECT 
  'VÉHICULES' as type,
  v.immatriculation as nom,
  v.organization_id,
  o.name as organisation
FROM vehicles v
LEFT JOIN organizations o ON v.organization_id = o.id

UNION ALL

SELECT 
  'CHAUFFEURS' as type,
  d.first_name || ' ' || d.last_name as nom,
  d.organization_id,
  o.name as organisation
FROM drivers d
LEFT JOIN organizations o ON d.organization_id = o.id;
```

**Résultat attendu :**
```json
{
  "type": "VÉHICULES",
  "nom": "AB-123-CD",
  "organization_id": "abc-123-marchand",
  "organisation": "Marchand & CO"
}
{
  "type": "CHAUFFEURS",
  "nom": "Jean Dupont",
  "organization_id": "abc-123-marchand",
  "organisation": "Marchand & CO"
}
```

✅ Si tous ont un `organization_id` → **PARFAIT !**  
❌ Si certains sont NULL → Répétez l'ÉTAPE 2

### **Test 2 : Dans l'application**

1. **Rechargez l'app** (`Ctrl+R`)

2. **Allez dans "Marchand & CO"**
   - Vous voyez votre véhicule ✅
   - Vous voyez votre chauffeur ✅

3. **Cliquez "Changer d'entreprise"**

4. **Allez dans "Ma SCI"**
   - ✅ Plus de véhicules ? **PARFAIT !**
   - ✅ Plus de chauffeurs ? **PARFAIT !**
   - ❌ Vous voyez toujours les mêmes ? → Problème !

### **Test 3 : Ajouter une nouvelle donnée**

1. **Dans "Ma SCI"**, ajoutez un véhicule test :
   - Immatriculation : "TEST-123"
   - Marque : "Test"
   - Modèle : "Test"

2. **Vérifiez dans la BDD :**
```sql
SELECT 
  immatriculation,
  organization_id,
  (SELECT name FROM organizations WHERE id = organization_id) as org_name
FROM vehicles
WHERE immatriculation = 'TEST-123';
```

**Résultat attendu :**
```json
{
  "immatriculation": "TEST-123",
  "organization_id": "def-456-sci",
  "org_name": "Ma SCI"
}
```

✅ Si `org_name` = "Ma SCI" → **CODE FRONTEND OK !**  
❌ Si NULL ou "Marchand & CO" → Problème dans le code !

---

## ✅ **CHECKLIST FINALE**

- [ ] ✅ Exécuté `FIX-SEPARATION-COMPLETE.sql`
- [ ] ✅ Trouvé les IDs de vos organisations
- [ ] ✅ Assigné tous les véhicules
- [ ] ✅ Assigné tous les chauffeurs
- [ ] ✅ Assigné tous les clients
- [ ] ✅ Rechargé l'application
- [ ] ✅ Test : "Ma SCI" n'affiche plus les données de "Marchand & CO"
- [ ] ✅ Test : Nouveau véhicule a le bon `organization_id`

---

## 🚨 **SI ÇA NE MARCHE TOUJOURS PAS**

### **Vous êtes peut-être admin !**

Les admins voient TOUTES les organisations (c'est voulu pour la gestion).

**Pour tester la séparation :**
1. Créez un utilisateur "manager" ou "user"
2. Ajoutez-le à UNE SEULE organisation
3. Connectez-vous avec ce compte
4. Vérifiez qu'il ne voit QUE les données de son organisation

### **Ou partagez les résultats de :**

```sql
-- Votre rôle
SELECT role FROM user_profiles WHERE id = auth.uid();

-- Vos organisations
SELECT o.name, om.role 
FROM organizations o
JOIN organization_members om ON o.id = om.organization_id
WHERE om.user_id = auth.uid();
```

---

## 🎯 **RÉSUMÉ**

**3 ÉTAPES :**
1. ✅ Exécutez `FIX-SEPARATION-COMPLETE.sql`
2. ✅ Assignez vos données existantes avec `UPDATE ... SET organization_id`
3. ✅ Testez en changeant d'organisation

**Après ça :**
- ✅ Marchand & CO ne voit QUE ses données
- ✅ Ma SCI ne voit QUE ses données
- ✅ Aucun mélange !

---

**🔥 COMMENCEZ PAR L'ÉTAPE 1 MAINTENANT ! 🔥**
