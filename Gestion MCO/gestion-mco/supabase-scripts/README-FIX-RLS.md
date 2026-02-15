# 🔒 Correction des Erreurs de Sécurité RLS

## 📋 Problèmes détectés

Le linter Supabase a détecté plusieurs erreurs de sécurité :

### ❌ ERREURS CRITIQUES (RLS désactivé)
- `planning_categories` - RLS non activé
- `clients_mco` - RLS non activé
- `vehicles_mco` - RLS non activé
- `user_roles` - RLS non activé
- `planning_events` - RLS non activé

### ⚠️ AVERTISSEMENTS
- Fonctions avec `search_path` mutable (problème de sécurité)
- Policies RLS trop permissives (avec `USING (true)`)
- Protection contre les mots de passe compromis désactivée

## ✅ Solution

Un script SQL a été créé : `fix-rls-security-errors.sql`

Ce script :
1. ✅ Active RLS sur toutes les tables manquantes
2. ✅ Crée des policies RLS de base (SELECT, INSERT, UPDATE, DELETE)
3. ✅ Ajoute des notes pour corriger les fonctions avec `search_path` mutable

## 🚀 Comment exécuter le script

### Option 1 : Via Supabase Dashboard (Recommandé)

1. Allez sur https://supabase.com/dashboard
2. Sélectionnez votre projet
3. Allez dans **SQL Editor**
4. Cliquez sur **New query**
5. Copiez-collez le contenu de `fix-rls-security-errors.sql`
6. Cliquez sur **Run** (ou Ctrl+Enter)

### Option 2 : Via Supabase CLI

```bash
cd "Gestion MCO/gestion-mco"
supabase db execute --file supabase-scripts/fix-rls-security-errors.sql
```

### Option 3 : Via psql

```bash
psql -h db.pqfatdcrzmvqlolnmxkb.supabase.co -U postgres -d postgres -f supabase-scripts/fix-rls-security-errors.sql
```

## 📝 Après l'exécution

1. Vérifiez dans le Supabase Dashboard que les erreurs RLS ont disparu
2. Testez votre application - les AbortError devraient être réduits
3. Les organisations devraient se charger correctement

## ⚠️ Notes importantes

- Les policies créées sont **permissives** (tous les utilisateurs authentifiés peuvent tout faire)
- Vous pouvez les restreindre plus tard selon vos besoins
- Les fonctions avec `search_path` mutable doivent être corrigées manuellement (voir les notes dans le script)

## 🔍 Vérification

Après l'exécution, vérifiez que :
- ✅ Les 5 tables ont maintenant RLS activé
- ✅ Les policies sont créées
- ✅ Plus d'erreurs RLS dans le linter Supabase
