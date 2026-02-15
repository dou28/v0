# Stockage universal-storage (historique flotte + factures)

Le stockage Google Drive suit la règle **universal-storage-logic** : tout est organisé sous une **racine** unique, par organisation puis par catégorie.

## Structure des dossiers

```
[Racine]  (ID : PARENT_FOLDER_ID ou 1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK)
└── [Nom Organisation]  (ex. Marchand & CO Atelier SCI)
    └── Historique interventions
        └── [IMMAT]  (ex. HE-090-YD)
            ├── Historique  (fichier Google Sheet, une feuille par véhicule)
            └── Factures    (YYYY-MM-DD - Facture [Garage].pdf)
```

- **Historique** : un fichier Google Sheet nommé `Historique` par véhicule. Il contient les lignes d’interventions (Date, Type, Garage, Kilométrage, Prix, Commentaire).
- **Factures** : nommage imposé `YYYY-MM-DD - Facture [Garage].pdf` (ou `YYYY-MM-DD - Facture.pdf` si pas de garage).

## Configuration

### 1. Racine de stockage (obligatoire)

1. Dans votre Google Drive, créez un dossier (ex. **Stockage Flotte**).
2. Partagez ce dossier avec l’email du **compte de service** (Éditeur).
3. Récupérez l’**ID du dossier** (dans l’URL : `https://drive.google.com/drive/folders/XXXXXXXXXX` → `XXXXXXXXXX`).
4. Dans **Supabase → Edge Functions → Secrets**, définissez :
   - `PARENT_FOLDER_ID` = `XXXXXXXXXX`  
   (ou laissez la valeur par défaut `1c0Z17arP_odxWuQqHz5PPVf-MeKHQ_oK` si ce dossier est déjà celui utilisé.)

### 2. (Optionnel) Transférer le stockage sur votre quota

Si vous voulez que les fichiers créés comptent sur **votre** quota Google (et non celui du compte de service) :

- Définissez le secret `DRIVE_STORAGE_OWNER_EMAIL` avec votre adresse Google.  
Les nouveaux Sheets seront transférés en propriété à cette adresse après création.

### 3. En cas d’erreur 507 (quota dépassé)

Si le compte de service n’a plus de quota :

1. Créez vous-même la structure : **Racine → [Nom de l’organisation] → Historique interventions → [IMMAT]**.
2. Dans le dossier de l’immatriculation, créez un Google Sheet nommé **Historique**.
3. Partagez ce fichier avec le compte de service (Éditeur).
4. L’app pourra alors utiliser ce fichier et y ajouter les lignes sans en créer un nouveau.

## Accès au stockage (éditeurs)

**Actuellement** : seuls le **compte de service** (création / écriture) et, si configuré, **`DRIVE_STORAGE_OWNER_EMAIL`** (propriétaire des Sheets créés) ont des droits sur le stockage Drive de l’organisation.

**Les membres de l’organisation** (`organization_members`) **ne sont pas** ajoutés automatiquement comme éditeurs sur le dossier ou les fichiers du stockage. L’accès se fait via l’app (Supabase + RLS), pas via le partage Drive. Si vous souhaitez que chaque membre ait aussi un accès direct (éditeur) au Drive de l’org, il faudrait l’implémenter (ex. Edge Function qui ajoute les emails des membres en « writer » sur le dossier org).

## Récapitulatif

| Élément              | Règle / Valeur                                      |
|----------------------|-----------------------------------------------------|
| Racine               | `PARENT_FOLDER_ID` ou défaut `1c0Z17arP_...`         |
| Catégorie véhicules  | `Historique interventions`                           |
| Sheet Historique     | Un fichier `Historique` par org (dans Historique interventions), tous véhicules |
| Nom des factures     | `YYYY-MM-DD - Facture [Garage].pdf`                 |
| Éditeurs Drive       | Compte de service + optionnel `DRIVE_STORAGE_OWNER_EMAIL` (pas les membres org) |
