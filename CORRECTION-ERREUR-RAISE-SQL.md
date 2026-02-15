# 🔧 Correction Erreur SQL - RAISE NOTICE

## ❌ Erreur Rencontrée

```
Error: Failed to run sql query: ERROR: 42601: too few parameters specified for RAISE CONTEXT: compilation of PL/pgSQL function "inline_code_block" near line 41
```

**Cause :** Les instructions `RAISE NOTICE '';` (avec une chaîne vide) causent une erreur de syntaxe dans PostgreSQL. `RAISE NOTICE` nécessite au moins un paramètre de format.

---

## ✅ Correction Appliquée

### Fichiers Corrigés

1. **`supabase-scripts/EXECUTE-CLEANUP-NOW.sql`**
   - Remplacement de tous les `RAISE NOTICE '';` par `RAISE NOTICE E'\n';`
   - Les lignes vides sont maintenant affichées avec `E'\n'` (nouvelle ligne)

2. **`supabase-scripts/TEST-CLEANUP-RPC.sql`**
   - Même correction appliquée
   - Tous les `RAISE NOTICE '';` ont été corrigés

### Solution Alternative : Script Simplifié

Un nouveau script ultra-simple a été créé : **`supabase-scripts/EXECUTE-SIMPLE.sql`**

Ce script contient uniquement :
```sql
SELECT cleanup_test_data() AS result;
```

**Avantages :**
- ✅ Pas de problème de syntaxe RAISE
- ✅ Exécution immédiate
- ✅ Résultat direct dans les résultats SQL

---

## 🚀 Utilisation

### Option 1 : Script Simplifié (Recommandé)

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Copiez-collez** :
   ```sql
   SELECT cleanup_test_data() AS result;
   ```
3. **Cliquez sur "Run"** ▶️

**Résultat :** Vous verrez directement le JSON avec le nombre de données nettoyées.

### Option 2 : Scripts Corrigés

Les scripts `EXECUTE-CLEANUP-NOW.sql` et `TEST-CLEANUP-RPC.sql` ont été corrigés et devraient maintenant fonctionner sans erreur.

---

## 📊 Résultat Attendu

Après exécution, vous devriez voir dans les résultats :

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

---

## 🔍 Explication Technique

**Problème :**
```sql
RAISE NOTICE '';  -- ❌ Erreur : chaîne vide
```

**Solution :**
```sql
RAISE NOTICE E'\n';  -- ✅ Affiche une nouvelle ligne
-- ou simplement supprimer la ligne vide
```

PostgreSQL exige que `RAISE NOTICE` ait au moins un paramètre de format (même si c'est juste une nouvelle ligne).

---

**Date de correction :** 25 janvier 2026  
**Statut :** ✅ Corrigé
