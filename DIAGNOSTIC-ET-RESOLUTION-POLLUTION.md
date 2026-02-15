# 🔍 Diagnostic et Résolution - Pollution Données de Test

## 📋 Situation Actuelle

**5 données de test restantes :**
- 2 organisation(s)
- 3 note(s) (toutes nécessitent permissions admin/creator)

**Problème :** Ces données ne peuvent pas être supprimées car vous n'avez pas le rôle 'admin' ou 'creator' dans les organisations concernées.

---

## 🔍 ÉTAPE 1 : Diagnostic (2 minutes)

### Test 1 : Vérifier si la fonction RPC existe

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Ouvrez le fichier** : `supabase-scripts/TEST-CLEANUP-RPC.sql`
3. **Copiez-collez TOUT le contenu** dans l'éditeur SQL
4. **Cliquez sur "Run"** ▶️

**Résultats possibles :**

#### ✅ Si vous voyez : "✅ La fonction cleanup_test_data() EXISTE"
→ La fonction est installée. Passez à l'ÉTAPE 2.

#### ❌ Si vous voyez : "❌ La fonction cleanup_test_data() N'EXISTE PAS"
→ La fonction n'est pas installée. Passez à l'ÉTAPE 3.

---

## 🧪 ÉTAPE 2 : Tester la fonction RPC (si elle existe)

Dans Supabase SQL Editor, exécutez :

```sql
SELECT cleanup_test_data();
```

**Résultats possibles :**

### ✅ Succès
```json
{
  "success": true,
  "cleaned": 5,
  "errors": [],
  "summary": "5 donnée(s) supprimée(s) avec succès",
  "details": {
    "organizations": 2,
    "notes": 3,
    "vehicles": 0,
    "clients": 0,
    "drivers": 0,
    "interventions": 0
  }
}
```
→ **Parfait !** Les données ont été supprimées. Rafraîchissez le DiagnosticCenter.

### ⚠️ Fonction retourne 0
```json
{
  "cleaned": 0,
  "summary": "0 donnée(s) supprimée(s) avec succès"
}
```
→ Les données de test ne correspondent peut-être pas aux patterns. Passez à l'ÉTAPE 4.

### ❌ Erreur
```json
{
  "error": "..."
}
```
→ Il y a une erreur dans la fonction. Passez à l'ÉTAPE 3 pour la réinstaller.

---

## 📥 ÉTAPE 3 : Installer la fonction RPC (2 minutes)

### Si la fonction n'existe pas ou retourne une erreur :

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Ouvrez le fichier** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
3. **Copiez-collez TOUT le contenu** (Ctrl+A, Ctrl+C, Ctrl+V)
4. **Cliquez sur "Run"** ▶️

**Résultat attendu :**
```
✅ FONCTION RPC cleanup_test_data() INSTALLÉE AVEC SUCCÈS
```

### Vérification

Exécutez à nouveau :
```sql
SELECT cleanup_test_data();
```

Si ça fonctionne, les données de test seront supprimées.

---

## 🔍 ÉTAPE 4 : Vérifier les données de test (si fonction retourne 0)

Si la fonction retourne `cleaned: 0` mais qu'il y a des données de test :

### Vérifier les noms exacts

Dans Supabase SQL Editor, exécutez :

```sql
-- Vérifier les organisations de test
SELECT id, name, created_at 
FROM organizations 
WHERE name ILIKE '%TEST%' 
   OR name ILIKE '%test%'
ORDER BY created_at DESC;

-- Vérifier les notes de test
SELECT id, title, organization_id, created_at 
FROM notes 
WHERE title ILIKE '%TEST%' 
   OR title ILIKE '%test%'
ORDER BY created_at DESC;
```

**Si des données apparaissent :**
- Vérifiez que les noms commencent bien par `TEST_`, `TEST_PERMISSIONS_`, etc.
- Si les noms sont différents, la fonction ne les détectera pas automatiquement

**Solution :** Supprimez-les manuellement via Supabase Dashboard → Table Editor, ou modifiez la fonction RPC pour inclure vos patterns spécifiques.

---

## 🎯 ÉTAPE 5 : Utiliser "Réparation Magique"

Une fois la fonction RPC installée et testée :

1. **Ouvrez le DiagnosticCenter** (Admin → Diagnostic)
2. **Cliquez sur "Réparation Magique"** ✨
3. **Le système utilisera automatiquement la fonction RPC**

**Résultat attendu :**
```
✅ Nettoyage via fonction RPC (contourne RLS): 5 donnée(s) supprimée(s)
```

---

## 🆘 Problèmes Courants

### Problème 1 : "permission denied"

**Cause :** Vous n'avez pas les permissions pour créer des fonctions.

**Solution :**
- Vérifiez que vous êtes connecté avec un compte administrateur Supabase
- Ou contactez l'administrateur du projet

### Problème 2 : "function already exists"

**Cause :** La fonction existe déjà.

**Solution :**
- C'est normal, le script utilise `CREATE OR REPLACE` pour mettre à jour
- L'installation devrait quand même fonctionner

### Problème 3 : Fonction retourne 0 mais données existent

**Cause :** Les noms des données ne correspondent pas aux patterns attendus.

**Solution :**
1. Vérifiez les noms exacts (voir ÉTAPE 4)
2. Supprimez-les manuellement ou modifiez la fonction pour inclure vos patterns

### Problème 4 : Erreur 401 JWT dans les logs

**Cause :** L'Edge Function retourne 401 (problème d'authentification).

**Solution :**
- Ignorez cette erreur, elle n'empêche pas la fonction RPC de fonctionner
- Le système bascule automatiquement sur la fonction RPC si l'Edge Function échoue

---

## ✅ Checklist de Résolution

- [ ] 1. Exécuter `TEST-CLEANUP-RPC.sql` pour diagnostiquer
- [ ] 2. Si fonction n'existe pas : Installer via `INSTALL-CLEANUP-RPC-NOW.sql`
- [ ] 3. Tester la fonction avec `SELECT cleanup_test_data();`
- [ ] 4. Vérifier que `cleaned > 0` dans le résultat
- [ ] 5. Utiliser "Réparation Magique" dans le DiagnosticCenter
- [ ] 6. Vérifier que le diagnostic "Détection de Pollution" passe au vert

---

## 📚 Fichiers de Référence

- **Script de test** : `supabase-scripts/TEST-CLEANUP-RPC.sql`
- **Script d'installation** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
- **Guide d'installation** : `GUIDE-INSTALLATION-RPC-CLEANUP.md`
- **Résolution finale** : `RESOLUTION-POLLUTION-FINALE.md`

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Guide complet de diagnostic et résolution
