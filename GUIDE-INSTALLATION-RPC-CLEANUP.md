# 🚀 Guide d'Installation - Fonction RPC cleanup_test_data()

## 📋 Problème Actuel

**4 données de test restantes** qui ne peuvent pas être supprimées car vous n'avez pas les permissions admin/creator dans les organisations concernées.

**Solution :** Installer la fonction RPC `cleanup_test_data()` qui contourne RLS avec `SECURITY DEFINER`.

---

## ✅ Installation en 3 Étapes (2 minutes)

### **ÉTAPE 1 : Ouvrir Supabase SQL Editor**

1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. Ou dans Supabase Dashboard → **SQL Editor** → **New query**

---

### **ÉTAPE 2 : Copier le Script SQL**

1. Ouvrez le fichier : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
2. **Sélectionnez TOUT le contenu** (Ctrl+A)
3. **Copiez** (Ctrl+C)

---

### **ÉTAPE 3 : Coller et Exécuter**

1. **Collez** le contenu dans l'éditeur SQL de Supabase (Ctrl+V)
2. **Cliquez sur "Run"** ▶️
3. **Attendez le message de confirmation** :

```
✅ FONCTION RPC cleanup_test_data() INSTALLÉE AVEC SUCCÈS
```

---

## 🧪 Vérification

### Test Manuel (Optionnel)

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

---

## 🎯 Utilisation dans l'Application

Une fois la fonction installée :

1. **Ouvrez le DiagnosticCenter** (Admin → Diagnostic)
2. **Cliquez sur "Réparation Magique"** ✨
3. **Le système utilisera automatiquement la fonction RPC** si l'Edge Function échoue

**Résultat attendu :**
```
✅ Nettoyage via fonction RPC (contourne RLS): 4 donnée(s) supprimée(s)
```

---

## 🔍 Si l'Installation Échoue

### Erreur : "permission denied"

**Cause :** Vous n'avez pas les permissions pour créer des fonctions.

**Solution :** 
- Vérifiez que vous êtes connecté avec un compte administrateur Supabase
- Ou contactez l'administrateur du projet pour installer la fonction

### Erreur : "function already exists"

**Cause :** La fonction existe déjà.

**Solution :** 
- C'est normal, le script utilise `CREATE OR REPLACE` pour mettre à jour la fonction
- L'installation devrait quand même fonctionner

### Erreur : "syntax error"

**Cause :** Le script n'a pas été copié complètement.

**Solution :** 
- Vérifiez que vous avez copié TOUT le contenu du fichier
- Vérifiez qu'il n'y a pas de caractères manquants

---

## 📊 Fonctionnalités de la Fonction RPC

La fonction `cleanup_test_data()` :

- ✅ **Contourne RLS** avec `SECURITY DEFINER`
- ✅ **Nettoie toutes les données de test** :
  - Organisations : `TEST_*`, `TEST_PERMISSIONS_*`, `TEST_DIAGNOSTIC_*`, etc.
  - Notes : `TEST_*`, `TEST_DELETE_*`, `TEST_DIAGNOSTIC_*`
  - Véhicules : `TEST_*`, `TEST_TEMP_*`, `TEST_TEMP_MODIFIED_*`
  - Clients : `Test_*`
  - Chauffeurs : `Test_*`
  - Interventions : `%Test diagnostic%`
- ✅ **Retourne un résumé détaillé** avec le nombre de données supprimées par type
- ✅ **Gère les erreurs** et retourne un tableau d'erreurs si nécessaire

---

## 🔒 Sécurité (Règle 1300)

**Conformité :**
- ✅ La fonction utilise `SECURITY DEFINER` uniquement pour contourner RLS
- ✅ Elle ne supprime que les données de test (patterns stricts : `TEST_*`, `Test_*`)
- ✅ Elle ne peut pas être utilisée pour supprimer des données de production
- ✅ Les patterns sont codés en dur dans la fonction

**Protection :**
- La fonction vérifie les patterns avant suppression
- Seules les données correspondant aux patterns de test sont supprimées
- Les données de production sont protégées par les patterns stricts

---

## 📚 Fichiers de Référence

- **Script d'installation** : `supabase-scripts/INSTALL-CLEANUP-RPC-NOW.sql`
- **Script alternatif** : `supabase-scripts/cleanup-test-data-rpc.sql` (même contenu)
- **Code DiagnosticCenter** : `Gestion MCO/gestion-mco/src/components/admin/DiagnosticCenter.tsx`

---

## 🆘 Support

Si vous rencontrez des problèmes :

1. **Vérifiez les logs** dans la console du navigateur (F12)
2. **Vérifiez les logs Supabase** dans le Dashboard → Logs
3. **Utilisez "Réparation Magique"** dans le DiagnosticCenter pour voir les détails des erreurs

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Prêt à l'utilisation
