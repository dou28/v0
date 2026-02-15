# 🔧 Solution Immédiate - Pollution Données de Test

## 📋 Problème Actuel

**4 données de test restantes :**
- 2 organisation(s)
- 2 note(s) (toutes nécessitent permissions admin/creator)

Ces données ne peuvent pas être supprimées car vous n'avez pas le rôle 'admin' ou 'creator' dans les organisations concernées.

---

## ✅ Solution en 2 Étapes (5 minutes)

### **ÉTAPE 1 : Installer la Fonction RPC (2 minutes)**

La fonction RPC `cleanup_test_data()` contourne RLS avec `SECURITY DEFINER` et peut supprimer toutes les données de test.

1. **Ouvrez Supabase Dashboard**
   - Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

2. **Ouvrez le fichier SQL**
   - Fichier : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`

3. **Copiez-collez dans l'éditeur SQL**
   - Sélectionnez tout le contenu (Ctrl+A, Ctrl+C)
   - Collez dans l'éditeur SQL du dashboard
   - Cliquez sur **"Run"**

4. **Vérifiez le résultat**
   Vous devriez voir :
   ```
   ✅ FONCTION RPC cleanup_test_data() INSTALLÉE AVEC SUCCÈS
   ```

---

### **ÉTAPE 2 : Utiliser la Réparation Magique (30 secondes)**

1. **Ouvrez l'application**
   - Allez sur : http://localhost:5173/
   - Connectez-vous si nécessaire

2. **Ouvrez le DiagnosticCenter**
   - Menu Admin → Diagnostic
   - Ou directement : http://localhost:5173/admin/diagnostic

3. **Cliquez sur "Réparation Magique"**
   - Le système va automatiquement :
     - Essayer l'Edge Function (si déployée)
     - Utiliser la fonction RPC (vient d'être installée)
     - Fallback sur la méthode normale si nécessaire

4. **Vérifiez le résultat**
   Vous devriez voir :
   ```
   ✅ Nettoyage via fonction RPC (contourne RLS): 4 donnée(s) supprimée(s)
   ```

---

## 🔍 Si ça ne fonctionne toujours pas

### Vérification 1 : La fonction RPC existe-t-elle ?

**Dans Supabase Dashboard → SQL Editor**, exécutez :

```sql
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'cleanup_test_data';
```

**Si aucun résultat :** La fonction n'est pas installée. Répétez l'ÉTAPE 1.

**Si résultat :** La fonction existe. Passez à la vérification 2.

---

### Vérification 2 : Tester la fonction manuellement

**Dans Supabase Dashboard → SQL Editor**, exécutez :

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

**Si `cleaned: 0` :** Les données de test ne correspondent peut-être pas aux patterns attendus. Vérifiez les noms dans la table.

---

### Vérification 3 : Vérifier les données de test

**Dans Supabase Dashboard → SQL Editor**, exécutez :

```sql
-- Vérifier les organisations de test
SELECT id, name, created_at 
FROM organizations 
WHERE name ILIKE 'TEST_%' 
   OR name ILIKE 'TEST_PERMISSIONS_%'
   OR name ILIKE 'TEST_DIAGNOSTIC_%'
   OR name ILIKE 'TEST_TEMP_ORG_%'
   OR name ILIKE 'TEST_PERMISSION_CHECK_%';

-- Vérifier les notes de test
SELECT id, title, organization_id, created_at 
FROM notes 
WHERE title ILIKE 'TEST_%' 
   OR title ILIKE 'TEST_DELETE_%'
   OR title ILIKE 'TEST_DIAGNOSTIC_%';
```

**Si des données apparaissent :** Elles devraient être supprimées par la fonction RPC.

**Si aucune donnée :** Le problème est peut-être résolu, rafraîchissez le DiagnosticCenter.

---

## 🚀 Alternative : Déployer l'Edge Function

Si vous préférez utiliser l'Edge Function (qui utilise la clé de service) :

### 1. Installer Supabase CLI (si pas déjà fait)

```powershell
npm install -g supabase
```

### 2. Se connecter

```powershell
supabase login
supabase link --project-ref pqfatdcrzmvqlolnmxkb
```

### 3. Configurer les secrets

```powershell
# Récupérez votre clé service_role depuis Supabase Dashboard → Settings → API
supabase secrets set SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<VOTRE_CLE_SERVICE_ROLE>
supabase secrets set SUPABASE_ANON_KEY=<VOTRE_CLE_ANON>
```

### 4. Déployer l'Edge Function

```powershell
cd "Gestion MCO/gestion-mco"
supabase functions deploy cleanup-test-data
```

### 5. Vérifier le déploiement

L'URL devrait être :
```
https://pqfatdcrzmvqlolnmxkb.supabase.co/functions/v1/cleanup-test-data
```

---

## 📊 Ordre de Priorité du Nettoyage

Le système essaie dans cet ordre :

1. **Edge Function** (`cleanup-test-data`)
   - Utilise la clé de service
   - Contourne complètement RLS
   - ✅ **Recommandé si déployée**

2. **Fonction RPC** (`cleanup_test_data()`)
   - Utilise `SECURITY DEFINER`
   - Contourne RLS
   - ✅ **Recommandé si Edge Function non disponible**

3. **Méthode normale** (`deleteAllTestData()`)
   - Respecte RLS
   - Peut être limitée par les permissions
   - ⚠️ **Peut ne pas supprimer toutes les données**

---

## ✅ Résultat Attendu

Après installation de la fonction RPC et utilisation de "Réparation Magique" :

```
✅ Nettoyage via fonction RPC (contourne RLS): 4 donnée(s) supprimée(s)

Détails:
- 2 organisation(s) supprimée(s)
- 2 note(s) supprimée(s)
```

Le diagnostic "Détection de Pollution" devrait passer au vert dans les 5-10 secondes suivantes.

---

## 📚 Fichiers de Référence

- **Script d'installation RPC** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
- **Script RPC complet** : `supabase-scripts/cleanup-test-data-rpc.sql`
- **Edge Function** : `Gestion MCO/gestion-mco/supabase/functions/cleanup-test-data/index.ts`
- **Code DiagnosticCenter** : `Gestion MCO/gestion-mco/src/components/admin/DiagnosticCenter.tsx`

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Solution prête à l'emploi
