# 🚀 Exécution Directe du SQL via API Supabase

## ⚡ Méthode Automatique (Conforme à la Règle d'Autonomie)

### Étape 1 : Créer la Fonction RPC

**Exécutez ce SQL dans le dashboard Supabase** :
1. Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. Copiez le contenu de : `supabase-scripts/create-debug-connection-rpc.sql`
3. Collez et cliquez sur **"Run"**

Cette fonction RPC utilise `SECURITY DEFINER` pour contourner RLS et créer la table automatiquement.

### Étape 2 : Appeler la Fonction RPC

Une fois la fonction créée, vous pouvez l'appeler directement depuis l'application ou via une requête :

```typescript
const { data, error } = await supabase.rpc('create_debug_connection_table');
```

Ou via SQL :
```sql
SELECT create_debug_connection_table();
```

## 📋 Alternative : Exécution Manuelle du SQL Complet

Si vous préférez exécuter le SQL complet directement :

1. **Ouvrez le dashboard** : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new
2. **Copiez le contenu de** : `supabase-scripts/create-debug-connection-table.sql`
3. **Collez et exécutez**

## ✅ Vérification

Après exécution, vérifiez :

```sql
SELECT * FROM debug_connection;
```

Vous devriez voir une ligne avec `status = 'Table créée avec succès - Connexion Supabase OK'`

## 🔒 Sécurité

- La fonction RPC utilise `SECURITY DEFINER` pour contourner RLS
- RLS est activé sur la table pour les utilisateurs authentifiés
- La table est dans le schéma `public`
