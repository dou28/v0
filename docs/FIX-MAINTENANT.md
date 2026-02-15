# 🚨 FIX IMMÉDIAT - VÉHICULES INVISIBLES

## ❌ LE PROBLÈME

Vos véhicules existent en base mais n'apparaissent pas dans l'application car ils n'ont **pas d'`organization_id`**.

L'application filtre les véhicules par organisation :
```typescript
supabase.from('vehicles').select('*').eq('organization_id', orgId)
```

→ Si `organization_id` est `NULL`, les véhicules sont invisibles.

---

## ✅ LA SOLUTION

### **Exécutez ce script :**

```
supabase-scripts/fix-vehicles-organization.sql
```

Ce script va :
1. 🔍 Trouver l'ID de **Marchand & CO**
2. 🚗 Assigner tous les véhicules sans organisation à **Marchand & CO**
3. 👤 Assigner tous les chauffeurs sans organisation à **Marchand & CO**
4. 👥 Assigner tous les clients sans organisation à **Marchand & CO**
5. 📊 Afficher un résumé par organisation

---

## 🚀 MARCHE À SUIVRE

### **1. Exécutez le script**

1. Ouvrez **Supabase SQL Editor**
2. Copiez tout le contenu de `fix-vehicles-organization.sql`
3. Collez et cliquez **"Run"**

### **2. Vérifiez le résumé**

Vous devriez voir :

```
✅ Organisation trouvée : Marchand & CO (ID: xxx)
📊 Total véhicules dans la base : 1
✅ 1 véhicules assignés à Marchand & CO
📊 Total chauffeurs dans la base : 1
✅ 1 chauffeurs assignés à Marchand & CO
```

Puis un tableau :
```
RÉSUMÉ PAR ORGANISATION
Marchand & CO : 1 véhicule, 1 chauffeur
```

### **3. Rechargez l'application**

```powershell
# Videz le cache Vite
cd "Gestion MCO/gestion-mco"
Remove-Item -Recurse -Force node_modules/.vite
npm run dev
```

Puis dans le navigateur :
- `http://localhost:3002`
- `Ctrl+Shift+R` pour forcer le rechargement

### **4. Vérifiez dans l'application**

- Allez dans le menu **"Véhicules"** ou **"Flotte"**
- ✅ Votre véhicule devrait apparaître !

---

## 📊 CE QUI VA ÊTRE AFFICHÉ

### **Si le script trouve des véhicules orphelins :**

```
✅ 1 véhicules assignés à Marchand & CO
```

### **Puis vous verrez :**

```
🚗 VÉHICULES MARCHAND & CO
| id | immatriculation | marque | modele | organization_id |
|----|-----------------|--------|--------|-----------------|
| xxx| AB-123-CD       | Peugeot| 208    | marchand-id     |
```

---

## ⚠️ SI LE SCRIPT NE TROUVE PAS MARCHAND & CO

Le script affichera :
```
❌ Organisation "Marchand & CO" non trouvée !
Organisations disponibles :
  - Duncan perso
  - GCMT du Centre
  - SCI
```

Dans ce cas, **vérifiez l'orthographe exacte** dans Supabase :
1. Dashboard → Table Editor → `organizations`
2. Notez le nom exact (majuscules, espaces, etc.)
3. Modifiez le script ligne 14 :
   ```sql
   WHERE name = 'NOM_EXACT_ICI'
   ```

---

## ✅ RÉSULTAT ATTENDU

Après exécution + rechargement :

| Avant | Après |
|-------|-------|
| ❌ Aucun véhicule | ✅ 1 véhicule visible |
| ❌ Aucun chauffeur | ✅ 1 chauffeur visible |
| ❌ Liste vide | ✅ Données Marchand & CO |

---

## 🎯 ACTION IMMÉDIATE

**Exécutez `fix-vehicles-organization.sql` MAINTENANT !** 🚀

---

**Date :** 11 Janvier 2026  
**Temps :** < 2 minutes  
**Difficulté :** 🟢 Facile
