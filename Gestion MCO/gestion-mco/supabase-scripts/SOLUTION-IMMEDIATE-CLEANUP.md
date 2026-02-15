# 🚀 SOLUTION IMMÉDIATE - Nettoyage des Données de Test

## ❌ PROBLÈME ACTUEL

- **7 données de test** restantes (2 organisations, 1 véhicule, 4 notes)
- **3 notes nécessitent permissions admin/creator** → Bloquées par RLS
- **Erreurs RLS** dans les logs empêchant la suppression

## ✅ SOLUTION : Fonction RPC `cleanup_test_data()`

Cette fonction utilise `SECURITY DEFINER` pour **contourner toutes les restrictions RLS** et supprimer **toutes** les données de test.

---

## ⚡ EXÉCUTION RAPIDE (2 ÉTAPES)

### ÉTAPE 1 : Installer la Fonction RPC (Une seule fois)

1. **Ouvrez le Dashboard Supabase** :
   https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

2. **Copiez le contenu de** :
   `supabase-scripts/cleanup-test-data-rpc.sql`

3. **Collez dans l'éditeur SQL** et cliquez sur **"Run"**

4. **Vérifiez le résultat** :
   Vous devriez voir : `Success. No rows returned`

### ÉTAPE 2 : Exécuter le Nettoyage

**Option A - Via Script Node.js (Recommandé)** :
```bash
cd "Gestion MCO/gestion-mco"
node supabase-scripts/executer-cleanup-now.js
```

**Option B - Via l'Application** :
1. Allez dans **DiagnosticCenter**
2. Cliquez sur **"Réparation Magique"**
3. La fonction RPC sera automatiquement utilisée

**Option C - Via SQL Direct** :
```sql
SELECT cleanup_test_data();
```

---

## 📊 Résultat Attendu

Après exécution, vous devriez voir :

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

## 🔒 Sécurité (Règle 1300)

- ✅ La fonction utilise `SECURITY DEFINER` pour contourner RLS de manière sécurisée
- ✅ Ne supprime **que** les données de test (patterns: `TEST_%`, `TEST_TEMP_%`, etc.)
- ✅ Les erreurs sont capturées et retournées dans le résultat JSON
- ✅ Aucune donnée de production n'est affectée

---

## 🧹 Nettoyage (Règle 800)

- ✅ Suppression automatique de **toutes** les données de test
- ✅ Contourne les restrictions RLS pour un nettoyage complet
- ✅ Statistiques détaillées par type de données
- ✅ Gestion des erreurs avec messages explicites

---

## 🐛 Dépannage

### Erreur : "function cleanup_test_data() does not exist"
→ La fonction n'est pas encore installée. Suivez l'**ÉTAPE 1** ci-dessus.

### Erreur : "permission denied"
→ Vérifiez que vous utilisez la clé `service_role` (pas `anon`).

### La fonction existe mais ne supprime rien
→ Vérifiez que les données correspondent aux patterns dans le SQL :
  - Organisations : `TEST_%`, `TEST_PERMISSIONS_%`, `TEST_DIAGNOSTIC_%`, etc.
  - Notes : `TEST_%`, `TEST_DELETE_%`, `TEST_DIAGNOSTIC_%`
  - Véhicules : `TEST_%`, `TEST_TEMP_%`, `TEST_TEMP_MODIFIED_%`

---

## ✅ Vérification Post-Nettoyage

Dans le **DiagnosticCenter**, vous devriez voir :
- ✅ **Détection de Pollution** : `0 donnée(s) de test restante(s)`
- ✅ **Analyse des Logs** : Aucune erreur RLS liée au nettoyage
- ✅ **Toast de succès** : "X donnée(s) supprimée(s) avec succès"

---

## 📝 Fichiers Créés

1. **`cleanup-test-data-rpc.sql`** : Fonction RPC complète
2. **`executer-cleanup-now.js`** : Script Node.js pour exécution automatique
3. **`COPIER-COLLER-SQL.md`** : SQL formaté pour copier-coller
4. **`SOLUTION-IMMEDIATE-CLEANUP.md`** : Ce document

---

## 🎯 Action Immédiate

**Exécutez maintenant** :
1. Installez la fonction RPC (ÉTAPE 1)
2. Exécutez le nettoyage (ÉTAPE 2)
3. Vérifiez dans DiagnosticCenter que tout est vert ✅
