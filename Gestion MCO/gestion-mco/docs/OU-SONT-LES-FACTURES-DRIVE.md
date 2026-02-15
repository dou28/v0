# Où sont les factures dans Google Drive ?

Les factures sont enregistrées avec le **compte Google** que vous avez connecté dans **Mon compte** (OAuth). Elles peuvent se trouver à **deux endroits** selon la configuration.

---

## Important : deux dossiers possibles avec le même nom

Le fichier **« Historique »** (Google Sheet) est créé par l’app avec le **compte de service**. Le dossier où vous le voyez (ex. **Historique interventions** → **HE-090-YD**) peut être un **dossier partagé** ou un espace du compte de service.

Les **factures** sont enregistrées avec **votre compte Google** (OAuth). Elles sont souvent dans un **autre** dossier qui a le même chemin mais sous **Mon Drive** :

- **Où vous voyez « Historique »** (Sheet) : peut être un dossier partagé / autre espace.
- **Où sont les factures** : souvent **Mon Drive** → [Nom org] → **Historique interventions** → [IMMAT].

Si dans un dossier **HE-090-YD** vous ne voyez que **« Historique »** et pas la facture, ouvrez **Mon Drive** et refaites le chemin : [Nom de l’organisation] → **Historique interventions** → **HE-090-YD**. La facture devrait s’y trouver.

---

## 1. Dans votre **Mon Drive** (le plus fréquent)

Si le dossier partagé (`PARENT_FOLDER_ID`) n’est pas accessible avec votre compte Google, l’app enregistre les factures dans **votre Drive personnel** :

**Mon Drive** → **[Nom de l’organisation]** → **Historique interventions** → **[Immatriculation du véhicule]** → fichier(s) facture

Exemple : **Mon Drive** → **Marchand & CO** → **Historique interventions** → **HE-090-YD** → `28-01-2026 - Facture SKODA.png`

---

## 2. Dans un **dossier partagé**

Si le dossier racine est partagé avec votre compte Google (Éditeur) et que `PARENT_FOLDER_ID` pointe vers ce dossier, les factures sont dans ce dossier partagé :

**[Dossier partagé]** → **[Nom de l’organisation]** → **Historique interventions** → **[Immatriculation]** → fichier(s)

---

## Comment retrouver une facture

1. **Dans l’app** : ouvrez le véhicule → interventions → cliquez sur le **nom de la facture** (badge) sous l’intervention. Un nouvel onglet s’ouvre sur le fichier dans Drive.
2. **Dans Google Drive** : barre de recherche → tapez le nom du fichier (ex. `Facture SKODA` ou `28-01-2026`).
3. **En parcourant** : allez dans **Mon Drive** → dossier avec le nom de votre organisation → **Historique interventions** → dossier avec l’immatriculation du véhicule.

---

## Si les deux dossiers sont vides (Mon Drive et dossier partagé)

Si vous ne voyez **aucune facture** ni dans **Mon Drive** → [Org] → Historique interventions → [IMMAT], ni dans l’autre dossier :

- L’**upload a probablement échoué**. Vérifiez :
  1. **Mon compte** → **Connecter Google Drive** (une seule fois). Sans cette étape, les factures ne sont pas envoyées vers Drive.
  2. Dans l’app, après avoir enregistré une intervention avec facture : un message **« X facture(s) enregistrée(s) »** s’est-il affiché ? Sinon, un message d’erreur (ex. 403, token Drive) a peut-être été affiché.
  3. **Secrets Supabase** (Edge Functions) : `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` doivent être renseignés pour l’OAuth utilisateur (voir `docs/CREER-GOOGLE-CLIENT-ID-SECRET.md`).
- Après avoir connecté Drive et configuré les secrets, réessayez d’ajouter une facture à une intervention.

---

## Si vous ne voyez toujours pas le fichier (un seul dossier vide)

- Vérifiez que le message **« X facture(s) enregistrée(s) »** s’est bien affiché après l’enregistrement (sinon l’upload a peut-être échoué).
- Vérifiez que vous êtes connecté à Google Drive dans **Mon compte** (une seule fois).
- Si vous aviez une erreur **403 / quota** avant : mettez à jour la fonction **vehicle-history-sheet** dans le Dashboard Supabase avec la dernière version du code, puis réessayez.

---

## Fallback : facture dans l'application (Supabase Storage)

Si l'envoi vers Google Drive échoue (Drive non connecté, token expiré, quota, etc.), l'application enregistre la facture dans **Supabase Storage** pour qu'elle reste consultable :

- Un message **« Facture enregistrée dans l'application (Drive indisponible). Cliquez sur son nom pour l'ouvrir. »** s'affiche.
- La facture est liée à l'intervention : cliquez sur son **nom** dans la fiche intervention pour l'ouvrir (lien signé Supabase).
- Pour que les factures apparaissent aussi dans Google Drive, connectez **Mon compte → Connecter Google Drive** et configurez `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (voir `docs/CREER-GOOGLE-CLIENT-ID-SECRET.md`).
