# Mise à jour de l’Edge Function vehicle-history-sheet sans Docker

Si vous voyez l’erreur **403 – "Service Accounts do not have storage quota"** lors de l’upload d’une facture, la fonction déployée sur Supabase utilise encore l’ancien code (compte de service). Il faut la mettre à jour pour utiliser le **Drive de l’utilisateur** (OAuth).

## Étapes (sans Docker)

1. **Ouvrir le Dashboard Supabase**  
   [app.supabase.com](https://app.supabase.com) → votre projet → **Edge Functions**.

2. **Ouvrir la fonction**  
   Cliquez sur **vehicle-history-sheet** dans la liste.

3. **Modifier le code**  
   - Si l’interface propose un éditeur de code :  
     Ouvrez le fichier local  
     `supabase/functions/vehicle-history-sheet/index.ts`  
     dans votre éditeur, copiez **tout** le contenu, puis collez-le dans l’éditeur du Dashboard (en remplaçant l’ancien code).  
   - Enregistrez / déployez (bouton **Save** ou **Deploy**).

4. **Vérifier la connexion Google Drive**  
   Dans l’app : **Mon compte** → **Connecter Google Drive** (une seule fois).  
   Les factures seront alors enregistrées dans **votre** Google Drive (sans quota du compte de service).

5. **Secrets Supabase**  
   **Project Settings** → **Edge Functions** → **Secrets** :  
   - `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` (pour l’OAuth utilisateur)  
   - `GOOGLE_DRIVE_CREDENTIALS` (pour la création des Sheets avec le compte de service)  
   - `PARENT_FOLDER_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`

Après mise à jour de la fonction et connexion Drive dans Mon compte, l’upload des factures doit fonctionner sans erreur de quota.
