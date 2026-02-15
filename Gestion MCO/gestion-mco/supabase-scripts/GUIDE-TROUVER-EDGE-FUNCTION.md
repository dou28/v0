# 📍 Guide : Où trouver l'Edge Function dans Supabase

## ✅ La fonction est bien déployée !

D'après la liste des fonctions, `force-cleanup-test-data` est **ACTIVE** et déployée.

## 🔍 Où la trouver dans Supabase Dashboard

### Option 1 : Via le menu latéral
1. Ouvrez : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
2. Dans le menu latéral gauche, cherchez **"Edge Functions"** (icône ⚡)
3. Cliquez dessus
4. Vous devriez voir la liste de toutes les fonctions, y compris `force-cleanup-test-data`

### Option 2 : Via Settings → Edge Functions
1. Ouvrez : https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb
2. Cliquez sur **"Settings"** (⚙️) dans le menu latéral
3. Cliquez sur **"Edge Functions"** dans le sous-menu
4. Ici vous pouvez voir les secrets et la configuration

### Option 3 : Lien direct
**Lien direct vers les Edge Functions** :
https://supabase.com/dashboard/project/pqfatdcrzmvqlolnmxkb/functions

## 🔐 Vérifier les Secrets

### Si vous êtes dans "Edge Functions" (liste)
1. Cliquez sur **"force-cleanup-test-data"**
2. Allez dans l'onglet **"Settings"** ou **"Secrets"**
3. Vérifiez que ces secrets existent :
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

### Si vous êtes dans "Settings → Edge Functions"
1. Faites défiler jusqu'à la section **"Secrets"**
2. Les secrets sont partagés entre toutes les fonctions
3. Vérifiez que ces secrets existent :
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

## ⚠️ Note sur "Advisors"

"Advisors" dans Supabase est une section différente qui donne des recommandations sur la base de données (index manquants, performances, etc.). Ce n'est **pas** là que se trouvent les Edge Functions.

## 🚀 Test de la Fonction

Une fois les secrets vérifiés, testez la fonction depuis l'application :
1. Allez dans **DiagnosticCenter**
2. Cliquez sur **"Réparation Magique"**
3. La fonction devrait maintenant fonctionner ✅
