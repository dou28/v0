# 🔧 Correction des Warnings de Performance Supabase

Ce dossier contient les scripts pour corriger les warnings de performance du Supabase Linter.

## 📋 Warnings concernés

1. **`auth_rls_initplan`** : Les politiques RLS réévaluent `auth.uid()` pour chaque ligne
2. **`multiple_permissive_policies`** : Plusieurs politiques permissives pour la même table/rôle/action

## 🚀 Ordre d'exécution

### Option 1 : Script complet (recommandé) ⭐

Exécutez ce script dans le **Supabase SQL Editor** :

**`fix-all-performance-warnings-complete.sql`**
- ✅ Optimise toutes les politiques RLS (auth_rls_initplan)
- ✅ Supprime les politiques redondantes (multiple_permissive_policies)
- ✅ Tout en un seul script, prêt à l'emploi

### Option 2 : Scripts séparés (si vous préférez)

Exécutez les scripts dans l'ordre suivant dans le **Supabase SQL Editor** :

1. **`fix-auth-rls-initplan-simple.sql`**
   - Optimise toutes les politiques RLS en remplaçant `auth.uid()` par `(select auth.uid())`
   - Améliore les performances en évaluant `auth.uid()` une seule fois par requête

2. **`fix-multiple-permissive-policies-simple.sql`**
   - Supprime les politiques redondantes
   - Garde les politiques les plus descriptives et spécifiques
   - Supprime les politiques génériques "Access X" en faveur de politiques plus spécifiques

## ⚠️ Important

1. **Sauvegarde** : Faites une sauvegarde de votre base de données avant d'exécuter ces scripts
2. **Test** : Testez toutes les fonctionnalités après exécution
3. **Vérification** : Relancez le Supabase Linter pour vérifier que les warnings ont disparu

## 📊 Détails des corrections

### `auth_rls_initplan`

**Problème** : Les politiques RLS utilisent `auth.uid()` directement, ce qui force PostgreSQL à réévaluer cette fonction pour chaque ligne.

**Solution** : Encapsuler dans `(select auth.uid())` pour que PostgreSQL évalue la fonction une seule fois par requête.

**Exemple** :
```sql
-- Avant (lent)
USING (organization_id IN (
  SELECT organization_id
  FROM organization_members
  WHERE user_id = auth.uid()
))

-- Après (rapide)
USING (organization_id IN (
  SELECT organization_id
  FROM organization_members
  WHERE user_id = (select auth.uid())
))
```

### `multiple_permissive_policies`

**Problème** : Plusieurs politiques permissives pour la même table, le même rôle et la même action. PostgreSQL doit évaluer toutes les politiques, ce qui ralentit les requêtes.

**Solution** : Supprimer les politiques redondantes en gardant les plus spécifiques et descriptives.

**Stratégie** :
- Supprimer les politiques génériques "Access X"
- Supprimer les politiques avec des noms génériques (`table_name_action`)
- Garder les politiques avec des noms descriptifs ("Users can...", "Admins can...")

## 🔍 Vérification

Après exécution, vérifiez :

1. **Supabase Linter** : Les warnings doivent avoir disparu
2. **Fonctionnalités** : Toutes les fonctionnalités doivent fonctionner normalement
3. **Performance** : Les requêtes doivent être plus rapides

## 📝 Notes

- Les scripts sont idempotents (peuvent être exécutés plusieurs fois)
- Les scripts utilisent `DROP POLICY IF EXISTS` pour éviter les erreurs
- Les erreurs sont capturées et affichées comme warnings

## 🆘 En cas de problème

Si vous rencontrez des problèmes après exécution :

1. Vérifiez les logs dans le Supabase SQL Editor
2. Restaurez votre sauvegarde si nécessaire
3. Vérifiez que toutes les politiques nécessaires existent toujours
