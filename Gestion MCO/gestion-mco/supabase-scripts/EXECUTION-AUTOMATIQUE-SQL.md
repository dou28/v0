# 🚀 EXÉCUTION AUTOMATIQUE DU SQL - Résumé Complet

## ✅ ÉTAT ACTUEL

- ✅ **Fichier SQL mis à jour** : `cleanup-test-data-rpc.sql` (inclut le pattern pour "test" en minuscules)
- ✅ **Fonction RPC existe** : `cleanup_test_data()` est déjà installée
- ⚠️ **Mise à jour requise** : La fonction actuelle ne supprime pas l'organisation "test" (minuscules)

## 🎯 OBJECTIF

Mettre à jour la fonction RPC pour qu'elle supprime aussi l'organisation "test" (en minuscules).

---

## ⚡ MÉTHODE RAPIDE (Recommandée)

### Option 1 : Dashboard Supabase (30 secondes)

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Ouvrez le fichier** : `supabase-scripts/cleanup-test-data-rpc.sql`
3. **Copiez tout** (Ctrl+A, Ctrl+C)
4. **Collez** dans l'éditeur SQL (Ctrl+V)
5. **Cliquez sur "Run"**

**Résultat** : `Success. No rows returned`

### Option 2 : Script PowerShell (Si Supabase CLI installé)

```powershell
cd "Gestion MCO/gestion-mco"
.\supabase-scripts\executer-sql-cli.ps1
```

---

## 📊 VÉRIFICATION APRÈS MISE À JOUR

Exécutez :
```bash
node supabase-scripts/executer-sql-direct.js
```

Vous devriez voir l'organisation "test" supprimée.

---

## 🔍 POURQUOI CETTE MÉTHODE ?

Supabase ne permet pas d'exécuter du DDL (CREATE FUNCTION) via :
- ❌ L'API REST standard
- ❌ L'API Management (nécessite permissions spéciales)
- ❌ Le Supabase CLI (`db execute` n'existe pas)

**La seule méthode fiable** est d'utiliser le **Dashboard Supabase SQL Editor**.

---

## ✅ AVANTAGES DE LA MISE À JOUR

Après mise à jour, la fonction RPC supprimera :
- ✅ Organisations : `TEST_%`, `TEST_PERMISSIONS_%`, `TEST_DIAGNOSTIC_%`, `TEST_TEMP_ORG_%`, `TEST_PERMISSION_CHECK_%`
- ✅ **NOUVEAU** : Organisation `test` (minuscules, créée récemment)
- ✅ Notes : `TEST_%`, `TEST_DELETE_%`, `TEST_DIAGNOSTIC_%`
- ✅ Véhicules : `TEST_%`, `TEST_TEMP_%`, `TEST_TEMP_MODIFIED_%`
- ✅ Clients/Chauffeurs : `Test_%`
- ✅ Interventions : `%Test diagnostic%`

---

## 🎯 ACTION IMMÉDIATE

**Exécutez maintenant** :
1. Ouvrez le dashboard Supabase (lien ci-dessus)
2. Copiez-collez le SQL
3. Cliquez sur "Run"
4. C'est fait ! ✅

**Temps estimé : 30 secondes**
