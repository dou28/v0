# 🚀 Installation de la Fonction RPC `cleanup_test_data()`

Cette fonction permet de nettoyer automatiquement toutes les données de test en contournant les restrictions RLS (Row Level Security).

## 📋 Méthode 1 : Installation Manuelle (Recommandée)

### Étapes :

1. **Ouvrez le Dashboard Supabase SQL Editor**
   - Allez sur : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/sql/new

2. **Copiez le contenu du fichier SQL**
   - Ouvrez : `supabase-scripts/cleanup-test-data-rpc.sql`
   - Sélectionnez tout le contenu (Ctrl+A)
   - Copiez (Ctrl+C)

3. **Collez dans l'éditeur SQL**
   - Collez le contenu dans l'éditeur SQL du dashboard
   - Vérifiez que le script est complet

4. **Exécutez le script**
   - Cliquez sur le bouton **"Run"** (ou appuyez sur Ctrl+Enter)
   - Attendez la confirmation : `Success. No rows returned`

5. **Vérifiez l'installation**
   - Dans l'application, cliquez sur **"Réparation Magique"**
   - La fonction sera automatiquement utilisée si elle existe

## 📋 Méthode 2 : Via Supabase CLI (Si disponible)

```bash
cd "Gestion MCO/gestion-mco"
supabase db execute -f supabase-scripts/cleanup-test-data-rpc.sql
```

**Note :** Cette méthode nécessite que vous soyez connecté au projet Supabase via CLI.

## 📋 Méthode 3 : Via Script PowerShell (Windows)

```powershell
cd "Gestion MCO/gestion-mco"
.\supabase-scripts\install-cleanup-rpc.ps1
```

**Note :** Ce script fournit des instructions si l'installation automatique échoue.

## ✅ Vérification

Une fois installée, la fonction peut être appelée directement depuis l'application :

```typescript
const { data, error } = await supabase.rpc('cleanup_test_data');
```

Si la fonction n'existe pas encore, l'application utilisera automatiquement :
1. La fonction RPC (si disponible)
2. L'Edge Function `cleanup-test-data` (si déployée)
3. La méthode client-side `deleteAllTestData()` (fallback)

## 🔒 Sécurité

- La fonction utilise `SECURITY DEFINER` pour contourner RLS
- Elle ne supprime que les données de test (commençant par `TEST_`, `TEST_TEMP_`, etc.)
- Les erreurs sont capturées et retournées dans le résultat JSON

## 📊 Résultat

La fonction retourne un objet JSON avec :
- `success`: `true` si l'exécution s'est bien passée
- `cleaned`: Nombre total de données supprimées
- `errors`: Tableau des erreurs éventuelles
- `summary`: Résumé textuel
- `details`: Détails par type de données (organizations, notes, vehicles, etc.)

## 🐛 Dépannage

### Erreur : "function cleanup_test_data() does not exist"
→ La fonction n'est pas encore installée. Suivez les étapes de la Méthode 1.

### Erreur : "permission denied"
→ Vérifiez que vous avez les droits d'exécution sur la base de données.

### La fonction existe mais ne supprime rien
→ Vérifiez que les données de test correspondent aux patterns dans le SQL :
  - Organisations : `TEST_%`, `TEST_PERMISSIONS_%`, `TEST_DIAGNOSTIC_%`, etc.
  - Notes : `TEST_%`, `TEST_DELETE_%`, `TEST_DIAGNOSTIC_%`
  - Véhicules : `TEST_%`, `TEST_TEMP_%`, `TEST_TEMP_MODIFIED_%`
  - Clients/Chauffeurs : `Test_%`
  - Interventions : `%Test diagnostic%`

## 📝 Notes

- La fonction peut être réexécutée sans risque (elle utilise `CREATE OR REPLACE`)
- Les données supprimées ne peuvent pas être récupérées
- La fonction est optimisée pour supprimer les données de test uniquement
