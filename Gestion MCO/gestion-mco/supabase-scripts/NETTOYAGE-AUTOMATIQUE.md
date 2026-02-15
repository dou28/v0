# 🚀 NETTOYAGE AUTOMATIQUE - Instructions Immédiates

## ❌ PROBLÈME ACTUEL

- **4 données de test** restantes (2 organisations, 2 notes)
- **Toutes nécessitent permissions admin/creator** → Bloquées par RLS
- **6 erreurs** dans les logs (4 RLS, 1 Supabase, 1 autre)

## ✅ SOLUTION : Fonction RPC `cleanup_test_data()`

Cette fonction utilise `SECURITY DEFINER` pour **contourner toutes les restrictions RLS**.

---

## ⚡ EXÉCUTION EN 2 ÉTAPES

### ÉTAPE 1 : Installer la Fonction RPC (Une seule fois - 30 secondes)

**Lien direct** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

1. **Ouvrez le lien ci-dessus**
2. **Ouvrez le fichier** : `supabase-scripts/cleanup-test-data-rpc.sql`
3. **Copiez TOUT le contenu** (Ctrl+A, puis Ctrl+C)
4. **Collez dans l'éditeur SQL** du dashboard (Ctrl+V)
5. **Cliquez sur "Run"** (ou Ctrl+Enter)

**Résultat attendu** : `Success. No rows returned`

### ÉTAPE 2 : Exécuter le Nettoyage

**Option A - Via l'Application (Recommandé)** :
1. Rechargez l'application (F5)
2. Allez dans **DiagnosticCenter**
3. Cliquez sur **"Réparation Magique"**
4. La fonction RPC sera automatiquement utilisée ✅

**Option B - Via Script Node.js** :
```bash
cd "Gestion MCO/gestion-mco"
node supabase-scripts/executer-cleanup-now.js
```

**Option C - Via SQL Direct** :
Dans le dashboard Supabase SQL Editor :
```sql
SELECT cleanup_test_data();
```

---

## 📊 Résultat Attendu

Après exécution, vous devriez voir :

```json
{
  "success": true,
  "cleaned": 4,
  "errors": [],
  "summary": "4 donnée(s) supprimée(s) avec succès",
  "details": {
    "organizations": 2,
    "notes": 2,
    "vehicles": 0,
    "clients": 0,
    "drivers": 0,
    "interventions": 0
  }
}
```

Dans le **DiagnosticCenter** :
- ✅ **Détection de Pollution** : `0 donnée(s) de test restante(s)`
- ✅ **Analyse des Logs** : Aucune erreur RLS
- ✅ **Toast de succès** : "4 donnée(s) supprimée(s) avec succès"

---

## 🔒 Sécurité (Règle 1300)

- ✅ Fonction avec `SECURITY DEFINER` pour contourner RLS de manière sécurisée
- ✅ Ne supprime **que** les données de test (patterns: `TEST_%`, etc.)
- ✅ Erreurs capturées et retournées dans le résultat JSON
- ✅ Aucune donnée de production affectée

---

## 🧹 Nettoyage (Règle 800)

- ✅ Suppression automatique de **toutes** les données de test
- ✅ Contourne les restrictions RLS pour un nettoyage complet
- ✅ Statistiques détaillées par type de données
- ✅ Gestion des erreurs avec messages explicites

---

## ⚠️ IMPORTANT

**La fonction RPC doit être installée UNE SEULE FOIS**. Une fois installée, elle sera automatiquement utilisée par :
- Le bouton "Réparation Magique" dans DiagnosticCenter
- Les scripts de nettoyage automatique
- Les appels directs via `supabase.rpc('cleanup_test_data')`

---

## 🐛 Dépannage

### "function cleanup_test_data() does not exist"
→ La fonction n'est pas encore installée. Suivez l'**ÉTAPE 1** ci-dessus.

### "permission denied"
→ Vérifiez que vous utilisez la clé `service_role` (pas `anon`).

### La fonction existe mais ne supprime rien
→ Vérifiez que les données correspondent aux patterns dans le SQL.

---

## ✅ Vérification Post-Nettoyage

1. **Rechargez l'application** (F5)
2. **Allez dans DiagnosticCenter**
3. **Cliquez sur "Lancer Analyse"**
4. **Vérifiez** :
   - ✅ Détection de Pollution : `0 donnée(s) de test restante(s)`
   - ✅ Analyse des Logs : Aucune erreur RLS
   - ✅ Tous les diagnostics au vert

---

## 📝 Fichiers Disponibles

1. **`cleanup-test-data-rpc.sql`** : Fonction RPC complète (à exécuter dans le dashboard)
2. **`executer-cleanup-now.js`** : Script Node.js pour exécution automatique
3. **`COPIER-COLLER-SQL.md`** : SQL formaté pour copier-coller
4. **`NETTOYAGE-AUTOMATIQUE.md`** : Ce document

---

## 🎯 ACTION IMMÉDIATE

**Exécutez maintenant** :
1. ✅ Installez la fonction RPC (ÉTAPE 1 - 30 secondes)
2. ✅ Exécutez le nettoyage (ÉTAPE 2)
3. ✅ Vérifiez dans DiagnosticCenter que tout est vert

**Temps total estimé : 1 minute** ⚡
