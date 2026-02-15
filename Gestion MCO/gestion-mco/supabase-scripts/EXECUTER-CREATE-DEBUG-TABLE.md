# 🚀 Exécution du SQL pour créer la table debug_connection

## ⚡ Méthode Rapide

### Option 1 : Via Dashboard Supabase (Recommandé)

1. **Ouvrez le Dashboard SQL Editor** :
   https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

2. **Copiez le contenu du fichier** :
   `supabase-scripts/create-debug-connection-table.sql`

3. **Collez dans l'éditeur SQL** et cliquez sur **"Run"**

### Option 2 : Via Fonction RPC (Automatique)

1. **Exécutez d'abord** :
   `supabase-scripts/create-debug-connection-rpc.sql`
   
   Cela crée une fonction RPC qui peut être appelée depuis l'application.

2. **Puis appelez la fonction** depuis l'application ou le dashboard :
   ```sql
   SELECT create_debug_connection_table();
   ```

## ✅ Vérification

Après exécution, vérifiez que la table existe :

```sql
SELECT * FROM debug_connection;
```

Vous devriez voir une ligne avec `status = 'Table créée avec succès - Connexion Supabase OK'`

## 📊 Structure de la Table

- `id` : UUID (clé primaire, généré automatiquement)
- `status` : TEXT (non null)
- `created_at` : TIMESTAMP WITH TIME ZONE (généré automatiquement)
- `updated_at` : TIMESTAMP WITH TIME ZONE (généré automatiquement)

## 🔒 Sécurité

- RLS (Row Level Security) est activé
- Politique permissive pour les utilisateurs authentifiés
- La table est dans le schéma `public`
