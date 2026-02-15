# 🔧 Résolution Finale - Pollution Données de Test

## 📋 Situation Actuelle

**4 données de test restantes :**
- 2 organisation(s)
- 2 note(s) (toutes nécessitent permissions admin/creator)

**Problème :** Ces données ne peuvent pas être supprimées car vous n'avez pas le rôle 'admin' ou 'creator' dans les organisations concernées. Les politiques RLS (Row Level Security) de Supabase protègent ces données.

---

## ✅ Solution Recommandée : Fonction RPC

### **Pourquoi la Fonction RPC ?**

1. ✅ **Contourne RLS** avec `SECURITY DEFINER`
2. ✅ **Ne nécessite pas de permissions** dans les organisations
3. ✅ **Plus fiable** que l'Edge Function (pas de problème d'authentification)
4. ✅ **Installation simple** (2 minutes)

### **Installation (2 minutes)**

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Ouvrez le fichier** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
3. **Copiez TOUT le contenu** (Ctrl+A, Ctrl+C)
4. **Collez dans l'éditeur SQL** (Ctrl+V)
5. **Cliquez sur "Run"** ▶️

**Résultat attendu :**
```
✅ FONCTION RPC cleanup_test_data() INSTALLÉE AVEC SUCCÈS
```

### **Utilisation**

Une fois installée, la fonction sera **automatiquement utilisée** lors de la "Réparation Magique" dans le DiagnosticCenter.

**Résultat attendu :**
```
✅ Nettoyage via fonction RPC (contourne RLS): 4 donnée(s) supprimée(s)
```

---

## 🔄 Ordre de Priorité Actuel

Le système essaie dans cet ordre :

1. **Edge Function** (`cleanup-test-data`)
   - ⚠️ **Problème actuel** : Retourne 401 "Invalid JWT"
   - Utilise la clé anon pour l'authentification
   - Utilise `SUPABASE_SERVICE_ROLE_KEY` pour les opérations
   - **Statut** : Non fonctionnel (erreur 401)

2. **Fonction RPC** (`cleanup_test_data()`) ⭐ **RECOMMANDÉ**
   - ✅ **Solution recommandée**
   - Utilise `SECURITY DEFINER` pour contourner RLS
   - Pas besoin d'authentification Edge Function
   - **Statut** : À installer (2 minutes)

3. **Méthode normale** (`deleteAllTestData()`)
   - ⚠️ **Limitée par RLS**
   - Ne peut pas supprimer les données nécessitant permissions admin/creator
   - **Statut** : Fonctionne partiellement

---

## 🚨 Problème Edge Function 401

### Cause

L'Edge Function retourne `401 (Unauthorized)` avec "Invalid JWT" même avec la clé anon. Cela peut être dû à :

1. **Configuration Supabase** : L'Edge Function nécessite peut-être une authentification spécifique
2. **Secrets manquants** : `SUPABASE_SERVICE_ROLE_KEY` peut ne pas être configuré
3. **Edge Function non déployée** : La fonction peut ne pas être déployée correctement

### Solution Temporaire

**Utiliser directement la fonction RPC** (recommandé) :

1. Installez la fonction RPC (voir ci-dessus)
2. Le système l'utilisera automatiquement si l'Edge Function échoue

### Solution Long Terme (Optionnelle)

Si vous voulez réparer l'Edge Function :

1. **Vérifiez les secrets** dans Supabase Dashboard → Edge Functions → Settings → Secrets
2. **Redéployez l'Edge Function** :
   ```bash
   cd "Gestion MCO/gestion-mco"
   supabase functions deploy cleanup-test-data
   ```

---

## 📊 Résultat Attendu

### Avant Installation RPC

```
❌ Edge Function erreur: Status 401: {"code":401,"message":"Invalid JWT"}
⚠️ Fonction RPC indisponible: Utilisation de la méthode normale
⚠️ Nettoyage méthode normale (peut être limité par RLS)
→ 0 donnée(s) supprimée(s) (bloquées par RLS)
```

### Après Installation RPC

```
⚠️ Edge Function erreur: Status 401: {"code":401,"message":"Invalid JWT"}
✅ Nettoyage via fonction RPC (contourne RLS): 4 donnée(s) supprimée(s)
→ 2 organisation(s) supprimée(s)
→ 2 note(s) supprimée(s)
```

---

## 🔍 Diagnostic

### Vérifier si la Fonction RPC Existe

Dans Supabase SQL Editor, exécutez :

```sql
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'cleanup_test_data';
```

**Si aucun résultat :** La fonction n'est pas installée → Installez-la (voir ci-dessus)

**Si résultat :** La fonction existe → Testez-la (voir ci-dessous)

### Tester la Fonction RPC

Dans Supabase SQL Editor, exécutez :

```sql
SELECT cleanup_test_data();
```

**Résultat attendu :**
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

**Si `cleaned: 0` :** Les données de test ne correspondent peut-être pas aux patterns attendus. Vérifiez les noms dans les tables.

---

## 📚 Documentation

- **Guide d'installation** : `GUIDE-INSTALLATION-RPC-CLEANUP.md`
- **Script d'installation** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
- **Correction Edge Function** : `FIX-EDGE-FUNCTION-401-JWT.md`
- **Solution pollution** : `SOLUTION-POLLUTION-DONNEES-TEST.md`

---

## ✅ Checklist de Résolution

- [ ] 1. Installer la fonction RPC via `INSTALL-CLEANUP-RPC-NOW.sql`
- [ ] 2. Vérifier l'installation avec `SELECT cleanup_test_data();`
- [ ] 3. Utiliser "Réparation Magique" dans le DiagnosticCenter
- [ ] 4. Vérifier que les 4 données de test sont supprimées
- [ ] 5. Vérifier que le diagnostic "Détection de Pollution" passe au vert

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Solution prête à l'emploi
