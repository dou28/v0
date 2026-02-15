# Gestion des photos d'inspection – Conception

## 1. Structure de la base de données et du stockage

### Lier une photo à un véhicule

- **Table `vehicle_inspection_photos`** (Supabase / Postgres)  
  Chaque enregistrement = une photo d’inspection liée à un véhicule.

  | Colonne            | Type      | Rôle |
  |--------------------|-----------|------|
  | `id`               | `uuid` PK | Identifiant unique (généré côté client ou `gen_random_uuid()`) |
  | `vehicle_id`       | `uuid` FK | Référence `vehicles.id` |
  | `organization_id`  | `uuid` FK | Pour RLS et isolation multi-orga |
  | `storage_path`     | `text`    | Chemin du fichier dans le bucket (ex. `inspection-photos/{org_id}/{vehicle_id}/{id}.jpg`) |
  | `comment`          | `text`    | Commentaire (ex. "Rayure aile gauche", "Pneu usé") |
  | `taken_at`         | `timestamptz` | Date/heure de prise de vue (optionnel, défaut `created_at`) |
  | `created_at`      | `timestamptz` | Création |
  | `created_by`      | `uuid`    | Optionnel : `auth.uid()` pour traçabilité |

- **Stockage (Supabase Storage)**  
  - Utilisation du bucket existant **`documents`** (déjà utilisé pour les factures).  
  - Chemin des fichiers :  
    `inspection-photos/{organization_id}/{vehicle_id}/{photo_id}.{ext}`  
  - Avantages : un seul bucket, politiques RLS réutilisables ou étendues, pas de nouveau bucket à créer.

- **Pourquoi ne pas mettre l’URL publique dans la table ?**  
  Les URLs signées Supabase expirent. On stocke uniquement `storage_path` et on génère une URL signée à la demande (affichage liste / détail). Ainsi, pas d’URL périmée en base.

---

## 2. Stratégie d’upload (rapide, y compris smartphone)

- **Compression côté client avant envoi**  
  Les photos smartphone font souvent 3–8 Mo. On réduit taille et résolution **avant** l’upload pour :
  - limiter le temps de transfert sur mobile ;
  - réduire l’usage bande passante et stockage.

  Méthode proposée :  
  - Utiliser une librairie type **`browser-image-compression`** (ou équivalent).  
  - Paramètres typiques : résolution max ~ 1920 px (grand côté), qualité JPEG ~ 0,85, format de sortie JPEG.  
  - Objectif : fichier < 500 Ko par photo sans dégradation visible pour une inspection.

- **Accès caméra sur mobile**  
  - `<input type="file" accept="image/*" capture="environment">` ou `capture="user"` selon besoin (caméra arrière / avant).  
  - Sur mobile, le navigateur propose directement la caméra ; sur desktop, sélection de fichier.

- **Upload direct vers Supabase Storage**  
  - Le client envoie le fichier (déjà compressé) vers Storage via l’API JS (`storage.from('documents').upload(...)`).  
  - Pas de passage par un serveur intermédiaire : moins de latence, moins de coût.

- **Ordre des opérations**  
  1. Utilisateur choisit/capture une image.  
  2. Compression côté navigateur.  
  3. Upload du blob vers `documents` avec le chemin `inspection-photos/...`.  
  4. Insertion d’une ligne dans `vehicle_inspection_photos` avec `storage_path`, `comment`, `vehicle_id`, `organization_id`, etc.

---

## 3. Affichage : galerie « Historique d’inspection »

- **Emplacement**  
  Dans la fiche véhicule (profil du véhicule), une section dédiée **« Historique d’inspection »** sous les infos techniques / crédit.

- **Liste des photos**  
  - Requête : `vehicle_inspection_photos` filtré par `vehicle_id`, tri par `taken_at` ou `created_at` décroissant.  
  - Affichage en **vignettes** (grille ou ligne scrollable).  
  - Pour chaque vignette : image (thumbnail ou URL signée de l’image en petit format si disponible), date, extrait du commentaire.

- **Agrandissement**  
  - Clic sur une vignette → ouverture en **modal / lightbox** (Dialog) avec :  
    - image en grand (URL signée),  
    - commentaire complet,  
    - date.

- **Avant / après ou historique**  
  - Pas de type « avant/après » en base pour l’instant : toutes les photos sont dans le même flux, ordonnées par date.  
  - Si besoin plus tard : ajout d’un champ optionnel `photo_type` (`'before' | 'after' | 'general'`) et filtrage ou regroupement dans l’UI.

---

## 4. Récapitulatif technique

| Besoin                    | Solution retenue |
|---------------------------|------------------|
| Lier photo ↔ véhicule     | Table `vehicle_inspection_photos` avec `vehicle_id` + `organization_id` |
| Stockage fichier          | Bucket `documents`, chemin `inspection-photos/{org_id}/{vehicle_id}/{id}.ext` |
| URL en base               | Non : uniquement `storage_path` ; URLs signées à la volée |
| Upload rapide / mobile    | Compression client (résolution + qualité) puis upload direct Storage |
| Caméra mobile             | `input[type=file]` avec `accept="image/*"` et `capture` |
| Galerie dans la fiche     | Section « Historique d’inspection » : vignettes + modal au clic |
| Commentaire par photo     | Champ `comment` dans `vehicle_inspection_photos` |

---

*Document de conception – Gestion des photos d’inspection.*
