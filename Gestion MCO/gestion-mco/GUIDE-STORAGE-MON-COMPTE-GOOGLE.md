# Utiliser ton compte Google pour le stockage

Pour que les Sheets "Historique véhicule" utilisent **ton quota Google** (ton compte) au lieu de celui du compte de service, suis ces étapes.

---

## 1. Créer un dossier dans ton Google Drive

1. Ouvre [Google Drive](https://drive.google.com) avec le compte Google qui a de l’espace (ton compte perso ou pro).
2. Crée un dossier, par exemple **Historique Véhicules**.
3. Ouvre ce dossier.
4. Récupère l’**ID du dossier** dans l’URL :
   - URL du type : `https://drive.google.com/drive/folders/XXXXXXXX`
   - L’ID est la partie **XXXXXXXX** (suite de lettres/chiffres).

---

## 2. Partager le dossier avec le compte de service

Le compte de service doit pouvoir écrire dans ce dossier.

1. Dans le dossier, clique sur **Partager** (ou clic droit → Partager).
2. Dans "Ajouter des personnes", colle l’**adresse e-mail du compte de service**.
   - Cette adresse est dans ton fichier de credentials Google (champ `client_email`), par exemple :  
     `xxx@xxx-xxx.iam.gserviceaccount.com`
   - Tu la trouves aussi dans la console Google Cloud (APIs & Services → Identifiants → compte de service).
3. Donne-lui le rôle **Éditeur**.
4. Enregistre (Envoyer / Partager).

---

## 3. Configurer Supabase (secrets des Edge Functions)

1. Va sur [Supabase Dashboard](https://supabase.com/dashboard) → ton projet.
2. **Project Settings** → **Edge Functions** (ou **Secrets**).
3. Ajoute ou modifie ces **secrets** :

| Secret | Valeur | Rôle |
|--------|--------|------|
| `PARENT_FOLDER_ID` | L’ID du dossier (étape 1) | Dossier dans lequel les Sheets sont créés (ton Drive). |
| `DRIVE_STORAGE_OWNER_EMAIL` | Ton adresse Gmail (ex. `toi@gmail.com`) | Après création, le Sheet est transféré à toi → le stockage compte sur **ton** quota. |

- Sans `PARENT_FOLDER_ID`, le code utilise l’ancien dossier par défaut.
- Sans `DRIVE_STORAGE_OWNER_EMAIL`, les fichiers restent au compte de service (quota actuel).

---

## 4. Redéployer les Edge Functions

Pour que les nouveaux secrets soient pris en compte :

```powershell
cd "Gestion MCO/gestion-mco"
npx supabase functions deploy vehicle-history-sheet
npx supabase functions deploy cleanup-google-sheets
```

---

## Résumé

- **Dossier** : créé dans **ton** Drive, partagé en **Éditeur** avec le compte de service.
- **PARENT_FOLDER_ID** : ID de ce dossier, mis dans les secrets Supabase.
- **DRIVE_STORAGE_OWNER_EMAIL** : ton adresse Gmail, mise dans les secrets Supabase.

Après ça, les **nouveaux** Sheets sont créés dans ton dossier et leur propriété est transférée à ton compte → le stockage est décompté de **ton** quota Google.

Les anciens Sheets (déjà créés) restent là où ils sont ; seuls les nouveaux utilisent ton compte.
