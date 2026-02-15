# 🔍 Solution - Fonction RPC Retourne cleaned: 0

## 📋 Situation Actuelle

**Fonction RPC exécutée** ✅  
**Résultat :** `cleaned: 0` (aucune donnée supprimée)  
**7 données de test restantes** selon le DiagnosticCenter

**Problème :** Les données de test ne correspondent pas aux patterns attendus par la fonction RPC.

---

## 🔍 ÉTAPE 1 : Vérifier les Noms Exactes (2 minutes)

### Exécuter le Script de Vérification

1. **Ouvrez** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Ouvrez le fichier** : `supabase-scripts/VERIFIER-DONNEES-TEST.sql`
3. **Copiez-collez TOUT le contenu** dans l'éditeur SQL
4. **Cliquez sur "Run"** ▶️

**Ce script va :**
- ✅ Lister toutes les organisations contenant "TEST"
- ✅ Lister toutes les notes contenant "TEST"
- ✅ Lister tous les véhicules contenant "TEST"
- ✅ Indiquer si chaque donnée est détectée par les patterns de la fonction RPC
- ✅ Afficher un résumé avec le nombre de données non détectées

**Résultat attendu :**
Vous verrez des tableaux avec :
- Les noms exacts des données de test
- Le statut de détection (✅ Détecté, ⚠️ Pattern différent, ❌ Non détecté)

---

## ✅ ÉTAPE 2 : Solutions selon le Résultat

### Si toutes les données sont "✅ Détecté"

**Causes possibles :**
1. Les données ont déjà été supprimées (mais le DiagnosticCenter n'a pas été rafraîchi)
2. Il y a un problème avec la fonction RPC

**Solution :**
1. Rafraîchissez le DiagnosticCenter (F5)
2. Vérifiez à nouveau le diagnostic "Détection de Pollution"

### Si certaines données sont "⚠️ Pattern différent" ou "❌ Non détecté"

**Cause :** Les noms ne correspondent pas aux patterns attendus.

**Solutions :**

#### Option A : Supprimer Manuellement (Recommandé)

1. **Ouvrez Supabase Dashboard** → **Table Editor**
2. **Trouvez les données** avec les noms exacts affichés dans le script
3. **Supprimez-les manuellement**

#### Option B : Modifier la Fonction RPC

Si vous avez beaucoup de données avec des patterns différents, modifiez la fonction RPC pour inclure vos patterns spécifiques.

---

## 🎯 Solution Rapide : Suppression Manuelle

### Pour les Organisations

1. **Supabase Dashboard** → **Table Editor** → **organizations**
2. **Filtrez** par nom contenant "TEST"
3. **Sélectionnez** les organisations de test
4. **Supprimez-les**

### Pour les Notes

1. **Supabase Dashboard** → **Table Editor** → **notes**
2. **Filtrez** par title contenant "TEST"
3. **Sélectionnez** les notes de test
4. **Supprimez-les**

### Pour les Véhicules

1. **Supabase Dashboard** → **Table Editor** → **vehicles**
2. **Filtrez** par immatriculation contenant "TEST"
3. **Sélectionnez** les véhicules de test
4. **Supprimez-les**

---

## 🔧 Alternative : Améliorer la Fonction RPC

Si vous voulez que la fonction RPC détecte automatiquement toutes les données contenant "TEST" (pas seulement celles commençant par "TEST_") :

### Modifier la Fonction RPC

Dans `INSTALL-CLEANUP-RPC-NOW.sql`, modifiez les patterns pour être plus larges :

**Avant :**
```sql
WHERE name ILIKE 'TEST_%'  -- Détecte seulement TEST_xxx
```

**Après :**
```sql
WHERE name ILIKE '%TEST%'  -- Détecte tout ce qui contient TEST
```

**⚠️ ATTENTION :** Cela peut supprimer des données légitimes contenant "TEST" dans le nom. Utilisez avec précaution.

---

## 📊 Résultat Attendu

Après suppression manuelle ou modification de la fonction RPC :

1. **Rafraîchissez le DiagnosticCenter** (F5)
2. **Vérifiez le diagnostic "Détection de Pollution"**
3. **Il devrait passer au vert** si toutes les données ont été supprimées

---

## 🆘 Si ça ne Fonctionne Toujours Pas

### Vérifier les Permissions RLS

Si vous ne pouvez pas supprimer manuellement à cause de RLS :

1. **Exécutez la fonction RPC directement** (elle contourne RLS) :
   ```sql
   SELECT cleanup_test_data();
   ```

2. **Si elle retourne toujours 0**, les patterns ne correspondent vraiment pas. Utilisez le script `VERIFIER-DONNEES-TEST.sql` pour voir les noms exacts.

---

**Date de création :** 25 janvier 2026  
**Statut :** ✅ Guide de diagnostic et résolution
