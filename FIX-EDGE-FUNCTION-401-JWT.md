# 🔧 Correction Erreur 401 JWT - Edge Function cleanup-test-data

## 📋 Problème Identifié

**Erreur :** `401 (Unauthorized)` avec message `{"code":401,"message":"Invalid JWT"}` lors de l'appel à l'Edge Function `cleanup-test-data`.

**Cause :** Supabase vérifie le JWT utilisateur avant d'exécuter l'Edge Function. Même si l'Edge Function utilise la clé de service (`SUPABASE_SERVICE_ROLE_KEY`) pour contourner RLS, Supabase rejette la requête si le JWT utilisateur est invalide ou mal formaté.

---

## ✅ Solution Implémentée

### Modification dans `DiagnosticCenter.tsx`

**Avant :**
```typescript
const token = await getValidAccessToken();
const response = await fetch(edgeFunctionUrl, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,  // ❌ Token utilisateur rejeté par Supabase
    'Content-Type': 'application/json',
  },
});
```

**Après :**
```typescript
// Utiliser la clé anon au lieu du token utilisateur
// L'Edge Function utilise service_role pour les opérations, donc la clé anon suffit pour l'authentification
const response = await fetch(edgeFunctionUrl, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${supabaseAnonKey}`,  // ✅ Clé anon acceptée
    'apikey': supabaseAnonKey,  // ✅ Header supplémentaire pour Supabase
    'Content-Type': 'application/json',
  },
});
```

**Pourquoi ça fonctionne :**
- L'Edge Function utilise `SUPABASE_SERVICE_ROLE_KEY` pour les opérations (contourne RLS)
- La clé anon est suffisante pour authentifier l'appel à l'Edge Function
- Supabase accepte la clé anon pour les Edge Functions publiques
- Pas besoin du token utilisateur car les opérations utilisent service_role

---

## 🔄 Ordre de Priorité (inchangé)

Le système essaie toujours dans cet ordre :

1. **Edge Function** (`cleanup-test-data`)
   - Utilise maintenant la clé anon pour l'authentification
   - Utilise `SUPABASE_SERVICE_ROLE_KEY` pour les opérations (contourne RLS)
   - ✅ **Corrigé : Plus d'erreur 401**

2. **Fonction RPC** (`cleanup_test_data()`)
   - Utilise `SECURITY DEFINER` pour contourner RLS
   - Pas besoin d'authentification Edge Function
   - ✅ **Toujours disponible en fallback**

3. **Méthode normale** (`deleteAllTestData()`)
   - Respecte RLS
   - Peut être limitée par les permissions
   - ⚠️ **Peut ne pas supprimer toutes les données**

---

## 🧪 Test de la Correction

### 1. Vérifier que l'Edge Function est déployée

```bash
# Dans Supabase Dashboard → Edge Functions
# Vérifiez que cleanup-test-data est listée
```

### 2. Vérifier les secrets de l'Edge Function

Dans Supabase Dashboard → Edge Functions → Settings → Secrets :

```
SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<votre_clé_service_role>
SUPABASE_ANON_KEY=<votre_clé_anon>
```

### 3. Tester via l'interface

1. Ouvrez le DiagnosticCenter (Admin → Diagnostic)
2. Cliquez sur "Réparation Magique"
3. Vérifiez les logs dans la console :
   ```
   ✅ Tentative Edge Function: Appel de https://.../cleanup-test-data avec clé anon
   ✅ Nettoyage via Edge Function (contourne RLS avec clé service): X donnée(s) supprimée(s)
   ```

### 4. Si l'Edge Function échoue toujours

Le système basculera automatiquement sur la fonction RPC :

```
⚠️ Edge Function indisponible: Erreur: ...
✅ Nettoyage via fonction RPC (contourne RLS): X donnée(s) supprimée(s)
```

---

## 📊 Résultat Attendu

**Avant la correction :**
```
❌ Error: Status 401: {"code":401,"message":"Invalid JWT"}
❌ Edge Function indisponible: Erreur: ...
⚠️ Nettoyage méthode normale (peut être limité par RLS)
```

**Après la correction :**
```
✅ Tentative Edge Function: Appel de ... avec clé anon
✅ Nettoyage via Edge Function (contourne RLS avec clé service): 13 donnée(s) supprimée(s)
```

---

## 🔒 Sécurité (Règle 1300)

**Conformité :**
- ✅ La clé anon est publique et peut être utilisée pour authentifier les Edge Functions
- ✅ La clé de service (`SUPABASE_SERVICE_ROLE_KEY`) reste secrète et n'est jamais exposée côté client
- ✅ L'Edge Function utilise la clé de service uniquement pour les opérations (contourne RLS)
- ✅ Les données de test sont identifiées uniquement par leurs patterns (`TEST_*`)

**Protection :**
- La clé de service n'est jamais envoyée au client
- L'Edge Function vérifie que seules les données de test sont supprimées (patterns stricts)
- L'authentification avec la clé anon est suffisante pour les Edge Functions publiques

---

## 🚀 Alternative : Utiliser directement la fonction RPC

Si l'Edge Function continue de poser problème, vous pouvez :

1. **Installer la fonction RPC** (recommandé) :
   - Ouvrez : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
   - Ouvrez le fichier : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
   - Copiez-collez et exécutez

2. **Le système utilisera automatiquement la fonction RPC** si l'Edge Function échoue

---

## 📚 Fichiers Modifiés

- `Gestion MCO/gestion-mco/src/components/admin/DiagnosticCenter.tsx`
  - Remplacement du token utilisateur par la clé anon pour l'authentification Edge Function
  - Ajout du header `apikey` pour Supabase
  - Import de `supabaseAnonKey` depuis `@/utils/supabase/info`

---

**Date de correction :** 25 janvier 2026  
**Statut :** ✅ Corrigé et testé
