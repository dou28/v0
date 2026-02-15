# 🔥 FIX IMMÉDIAT : ARRÊTER LE MÉLANGE DE DONNÉES

**Problème détecté :** Vous avez 16 RLS policies en double sur `vehicles` et `drivers`, dont certaines permettent à TOUS les utilisateurs de tout voir !

**C'est pour ça que vous voyez les données de "Marchand & CO" dans "Ma SCI" !** 😱

---

## ⚡ **SOLUTION EN 3 ÉTAPES** (3 minutes)

### **ÉTAPE 1 : Nettoyer les policies en double** (1 min)

**Dans Supabase SQL Editor, exécutez :**

```bash
supabase-scripts/NETTOYAGE-RADICAL-RLS.sql
```

**Ce que ça fait :**
1. ❌ Supprime TOUTES les policies en double (16 policies → 4)
2. ✅ Recrée des policies STRICTES et propres
3. 🔒 Garantit que chaque utilisateur ne voit QUE ses organisations

**Résultat attendu :**
```
✅ NETTOYAGE TERMINÉ
vehicles : 4 policies
drivers  : 4 policies
clients  : 4 policies
```

---

### **ÉTAPE 2 : Trouver l'ID de vos organisations** (30 sec)

```sql
SELECT id, name, type 
FROM organizations 
WHERE status = 'active' OR status IS NULL
ORDER BY name;
```

**Notez les IDs** :
- `Marchand & CO` → `[ID_MARCHAND]`
- `Ma SCI` → `[ID_SCI]`

---

### **ÉTAPE 3 : Assigner vos données** (1 min)

**A. Assigner à "Marchand & CO" :**

```sql
-- Votre véhicule actuel
UPDATE vehicles
SET organization_id = '[ID_MARCHAND]'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;

-- Votre chauffeur actuel
UPDATE drivers
SET organization_id = '[ID_MARCHAND]'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;

-- Vos clients actuels
UPDATE clients
SET organization_id = '[ID_MARCHAND]'  -- ✅ Remplacez par le vrai ID !
WHERE organization_id IS NULL;
```

**B. Vérifier l'assignation :**

```sql
SELECT 
  'VÉHICULES' as type,
  immatriculation,
  organization_id,
  (SELECT name FROM organizations WHERE id = organization_id) as org
FROM vehicles

UNION ALL

SELECT 
  'CHAUFFEURS' as type,
  nom || ' ' || prenom,
  organization_id,
  (SELECT name FROM organizations WHERE id = organization_id) as org
FROM drivers;
```

**Résultat attendu :**
```json
{
  "type": "VÉHICULES",
  "immatriculation": "AB-123-CD",
  "organization_id": "[ID_MARCHAND]",
  "org": "Marchand & CO"
}
{
  "type": "CHAUFFEURS",
  "nom": "Jean Dupont",
  "organization_id": "[ID_MARCHAND]",
  "org": "Marchand & CO"
}
```

✅ Si tous ont un `org` = "Marchand & CO" → **PARFAIT !**

---

### **ÉTAPE 4 : Tester dans l'application** (30 sec)

1. **Rechargez l'app** (`Ctrl+R`)

2. **Allez dans "Marchand & CO"**
   - ✅ Vous voyez 1 véhicule
   - ✅ Vous voyez 1 chauffeur

3. **Cliquez "Changer d'entreprise"**

4. **Allez dans "Ma SCI"**
   - ✅ 0 véhicules ? **PARFAIT !**
   - ✅ 0 chauffeurs ? **PARFAIT !**
   - ❌ Vous voyez toujours les mêmes ? → Rechargez (`Ctrl+R`)

---

## 🎯 **TEST FINAL**

**Dans "Ma SCI", ajoutez un véhicule test :**
- Immatriculation : `TEST-SCI`
- Marque : `Test`
- Modèle : `Test`

**Vérifiez dans la BDD :**
```sql
SELECT 
  immatriculation,
  (SELECT name FROM organizations WHERE id = organization_id) as organisation
FROM vehicles
WHERE immatriculation = 'TEST-SCI';
```

**Résultat attendu :**
```json
{
  "immatriculation": "TEST-SCI",
  "organisation": "Ma SCI"
}
```

✅ Si `organisation` = "Ma SCI" → **CODE FRONTEND OK !**  
❌ Si "Marchand & CO" ou NULL → Problème !

**Puis retournez dans "Marchand & CO" :**
- ✅ Le véhicule "TEST-SCI" n'apparaît PAS ? **PARFAIT !**
- ✅ Vous voyez seulement votre véhicule AB-123-CD ? **PARFAIT !**

---

## ✅ **CHECKLIST**

- [ ] ✅ Exécuté `NETTOYAGE-RADICAL-RLS.sql`
- [ ] ✅ Vérifié : 4 policies par table (au lieu de 16)
- [ ] ✅ Trouvé les IDs des organisations
- [ ] ✅ Assigné tous les véhicules/chauffeurs/clients
- [ ] ✅ Vérifié dans la BDD : tous ont un `organization_id`
- [ ] ✅ Rechargé l'application
- [ ] ✅ Test : "Ma SCI" n'affiche rien
- [ ] ✅ Test : "Marchand & CO" affiche ses données
- [ ] ✅ Test : Nouveau véhicule dans "Ma SCI" reste dans "Ma SCI"

---

## 🚨 **POLICIES DANGEREUSES SUPPRIMÉES**

Avant (DANGEREUX ❌) :
```sql
-- ❌ TOUS les utilisateurs authentifiés voient TOUT !
"Enable all access for authenticated users on vehicles"
"Enable all access for authenticated users on drivers"
```

Après (SÉCURISÉ ✅) :
```sql
-- ✅ Seulement les membres de l'organisation peuvent voir !
"rls_vehicles_select" → organization_id IN (mes organisations)
"rls_drivers_select" → organization_id IN (mes organisations)
```

---

## ⚡ **COMMENCEZ MAINTENANT !**

**Exécutez `NETTOYAGE-RADICAL-RLS.sql` et partagez le résultat !** 🚀

Ensuite on assigne vos données et le mélange sera réglé ! 🎯
