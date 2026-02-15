# ⚡ ACTION IMMÉDIATE - Nettoyage des Données de Test

## 🎯 Solution la Plus Rapide (30 secondes)

La fonction RPC `cleanup_test_data()` est **déjà installée** (visible dans votre image). Il suffit de l'exécuter directement.

---

## ✅ ÉTAPE UNIQUE : Exécuter la Fonction RPC

### **1. Ouvrez Supabase SQL Editor**

Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

### **2. Copiez-Collez ce Code**

```sql
SELECT cleanup_test_data();
```

### **3. Cliquez sur "Run"** ▶️

---

## 📊 Résultat Attendu

Vous devriez voir dans les résultats :

```json
{
  "success": true,
  "cleaned": 7,
  "errors": [],
  "summary": "7 donnée(s) supprimée(s) avec succès",
  "details": {
    "organizations": 2,
    "notes": 4,
    "vehicles": 1,
    "clients": 0,
    "drivers": 0,
    "interventions": 0
  }
}
```

**Si vous voyez `cleaned: 7`** → ✅ **Parfait !** Les données ont été supprimées. Rafraîchissez le DiagnosticCenter.

**Si vous voyez `cleaned: 0`** → ⚠️ Les patterns ne correspondent pas. Voir section "Diagnostic" ci-dessous.

---

## 🔍 Diagnostic (si cleaned = 0)

Si la fonction retourne `cleaned: 0` mais qu'il y a toujours des données de test :

### Vérifier les Noms Exactes

Exécutez dans Supabase SQL Editor :

```sql
-- Vérifier les organisations
SELECT id, name, created_at 
FROM organizations 
WHERE name ILIKE '%TEST%' OR name ILIKE '%test%';

-- Vérifier les notes
SELECT id, title, created_at 
FROM notes 
WHERE title ILIKE '%TEST%' OR title ILIKE '%test%';

-- Vérifier les véhicules
SELECT id, immatriculation, created_at 
FROM vehicles 
WHERE immatriculation ILIKE '%TEST%' OR immatriculation ILIKE '%test%';
```

**Si des données apparaissent :**
- Notez les noms exacts
- Supprimez-les manuellement via Supabase Dashboard → Table Editor
- Ou modifiez la fonction RPC pour inclure vos patterns spécifiques

---

## 🎯 Alternative : Script Complet

Si vous préférez un script avec messages détaillés :

1. **Ouvrez le fichier** : `supabase-scripts/EXECUTE-CLEANUP-NOW.sql`
2. **Copiez-collez tout le contenu** dans Supabase SQL Editor
3. **Cliquez sur "Run"**

Ce script affichera des messages détaillés sur ce qui a été supprimé.

---

## ✅ Vérification

Après exécution :

1. **Rafraîchissez le DiagnosticCenter** (F5 ou Ctrl+R)
2. **Vérifiez le diagnostic "Détection de Pollution"**
3. **Il devrait passer au vert** si toutes les données ont été supprimées

---

## 🆘 Si ça ne Fonctionne Pas

### Problème : Fonction retourne toujours 0

**Solution :** Les noms des données ne correspondent pas aux patterns. Supprimez-les manuellement via Supabase Dashboard → Table Editor.

### Problème : Erreur lors de l'exécution

**Solution :** 
1. Vérifiez les logs Supabase Dashboard → Logs
2. Réinstallez la fonction via `INSTALL-CLEANUP-RPC-NOW.sql`

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Solution la plus rapide (30 secondes)
