# Dossier technique – Recherche véhicules d’occasion (pour Cursor)

## Avis sur le spec

- **Points forts** : Moteur de fiabilité (score Diesel), filtres experts (Crit’Air, km annuel), HistoVec + carte grise, favoris et alertes. Très adapté au marché français.
- **À adapter** : Le projet actuel utilise **Supabase (PostgreSQL)** et **React/Vite**, pas Prisma ni Next.js. Il faut soit :
  - **Option A** : Modèles Supabase (tables `cars`, `favorites`, `search_alerts`, `price_history`) + Edge Functions ou API routes pour la logique, **ou**
  - **Option B** : Module séparé (sous-dossier ou microservice) avec Prisma si tu veux garder Prisma pour cette partie.
- **Ordre conseillé** : Donner les blocs dans l’ordre ci‑dessous pour poser d’abord la structure, puis l’algo, puis l’UI.

---

## BLOC 1 – Architecture et base de données

À donner en premier pour poser les fondations.

```
Agis en tant que Lead Developer Fullstack. Nous allons bâtir une plateforme de recherche de véhicules d'occasion Diesel ultra-fiables pour le marché français.

Instructions :

Génère un schéma (Supabase/PostgreSQL ou Prisma selon le projet) :

- User : id, email, password_hash, created_at (si pas déjà existant via auth.users).
- Car : make, model, year, engine_size, power_cv, fuel (Diesel par défaut), transmission (BVA/BVM), mileage, price, reliability_score (Int), is_first_hand (Boolean), maintenance_book (Boolean), is_france_origin (Boolean), vin (optionnel), city, zip_code, organization_id (pour multi-org), created_at, updated_at.
- Favorite : user_id, car_id, created_at (relation Many-to-Many User–Car).
- SearchAlert : user_id, filters (JSONB), is_active, created_at.
- PriceHistory : car_id, price, recorded_at (pour tracer les baisses de prix).

Ajoute des index sur make, model, reliability_score et organization_id pour optimiser les recherches.

Si le projet utilise Supabase : fournis les migrations SQL (CREATE TABLE, INDEX, RLS). Si le projet utilise Prisma : fournis le schema.prisma.
```

---

## BLOC 2 – Moteur de score de fiabilité (algorithme)

Copier ce bloc pour définir la logique métier.

```
Crée un fichier lib/reliabilityEngine.ts (ou src/lib/reliabilityEngine.ts). Ce moteur doit calculer un reliabilityScore sur 100 pour chaque véhicule selon ces critères stricts :

1. Bonus Moteur (+25 pts) : Si engine contient '2.0 dCi', '2.0 BlueHDi 150/180', '2.0 TDI', 'B47', 'OM654', ou '2.2 CRDi'.

2. Malus Critique (-45 pts) : Si moteur = '1.2 PureTech' ou '1.5 BlueHDi' (si année < 2023).

3. Usage Diesel :
   - Si km annuel (mileage / âge du véhicule en années) est entre 15k et 25k km : +15 pts.
   - Si km annuel < 8k km : -25 pts (risque d'encrassement FAP/EGR).

4. Historique : +10 pts pour '1ère main' (is_first_hand), +10 pts pour 'Carnet à jour' (maintenance_book).

5. Origine : -15 pts si is_france_origin est faux (risques sur l'historique importé).

La fonction doit exporter calculateScore(car: CarInput): number pour être utilisée lors de l'import ou de l'affichage des données. Le score final doit être plafonné entre 0 et 100.
```

---

## BLOC 3 – Interface de recherche et filtres experts

Pour le frontend (React + Tailwind).

```
Crée le composant SearchFilters.tsx avec Tailwind CSS :

- Filtres standard : Marque, Modèle, Prix (min/max), Kilométrage (min/max).
- Toggle "Expert Fiabilité" : une fois activé, filtre uniquement les voitures avec reliabilityScore >= 80.
- Contrainte Diesel France : si le carburant est Diesel, impose une année minimum 2011 (Crit'Air 2 minimum) et propose un filtre optionnel "Crit'Air 1" (Diesel à partir de 2021).
- Bouton "Enregistrer la recherche" : crée une SearchAlert en base (API ou Supabase client) avec les filtres courants en JSON.
```

---

## BLOC 4 – Système de favoris et dashboard

```
Implémente :

- Composant CarCard :
  - Badge de couleur pour le score : Vert (>80), Orange (60–80), Rouge (<60).
  - Icône cœur (Lucide-React). Au clic, appelle une API ou Supabase pour ajouter/supprimer des favoris (table favorites).
- Page /favoris (ou route dédiée) : grille des véhicules likés par l'utilisateur.
- Indicateur de prix : si le prix actuel est inférieur au premier enregistrement dans PriceHistory, affiche un badge "Baisse de prix" avec le montant de l'économie.
```

---

## BLOC 5 – Intégrations France

```
Sur chaque fiche véhicule (page produit) :

1. Bouton HistoVec : lien externe vers https://histovec.interieur.gouv.fr/histovec/acheteur avec un court texte expliquant l'importance de demander le rapport au vendeur.

2. Calculateur de carte grise : petit module qui estime le coût du certificat d'immatriculation selon la puissance fiscale (power_cv) et la région (moyenne ~45€/CV). Affiche le résultat en euros.
```

---

## BLOC 6 – Design et style

```
Applique un style "SaaS Moderne" :

- Police : Inter ou Geist.
- Couleurs : fond très clair ou mode sombre profond (ex. Slate-900). Accents bleu/indigo pour la confiance.
- Cartes : bordures légères, ombres douces, transitions fluides au survol.
- Accessibilité : composants Headless UI ou Radix UI pour modales et menus déroulants.
```

---

## Rappel stack actuel (Gestion MCO)

- **Front** : React, Vite, Tailwind, Radix UI, Motion.
- **Back** : Supabase (Auth, PostgreSQL, RLS).
- **Orgs** : Un type d’organisation "Recherche véhicules d’occasion" a été ajouté sur la page de sélection d’organisation (SelectOrgPage). Le module "recherche véhicules d’occasion" peut être une section ou une app à part entière selon l’org choisie.

Tu peux copier-coller chaque BLOC dans Cursor dans l’ordre 1 → 6 pour faire implémenter la fonctionnalité pas à pas.
