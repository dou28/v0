# Modifications entre 0.1.63 et 0.1.67

Ce document recense les changements réalisés sur cette plage de versions. La version actuelle du projet est **0.1.67** (dans `package.json`).

---

## 1. Gestion des photos d’inspection (véhicules)

**Objectif :** ajout, stockage et affichage de photos d’inspection par véhicule.

| Élément | Emplacement |
|--------|-------------|
| Documentation / schéma BDD | `docs/GESTION-PHOTOS-INSPECTION.md` |
| Table Supabase | `vehicle_inspection_photos` (migration déjà appliquée) |
| Service (compression, upload, liste, URLs signées) | `src/services/inspectionPhotosService.ts` |
| Composant upload (bouton + commentaire) | `src/components/inspection/InspectionPhotoUpload.tsx` |
| Galerie (vignettes + lightbox + suppression) | `src/components/inspection/InspectionPhotoGallery.tsx` |
| Intégration dans la fiche véhicule | `src/components/VehiclesManager.tsx` (section « Historique d'inspection ») |

---

## 2. Module Alertes de maintenance (révision km)

**Objectif :** alertes par kilométrage (révision proche / alerte révision) et historique des entretiens.

| Élément | Emplacement |
|--------|-------------|
| Calcul échéances (km actuel vs prochaine révision) | `src/utils/maintenanceAlerts.ts` |
| Carte Dashboard « Alertes révision » + dialogue liste véhicules | `src/components/Dashboard.tsx` |
| Badge révision (fiche véhicule) + bouton « Historique des entretiens » | `src/components/VehiclesManager.tsx` |
| Sheet « Historique des entretiens » (interventions + factures) | `src/components/VehicleMaintenanceHistory.tsx` |

---

## 3. Déploiement Cloudflare Pages

**Objectif :** déployer sur le bon projet Cloudflare et inclure Cloudflare dans « deploy partout ».

| Élément | Emplacement |
|--------|-------------|
| Script npm | `package.json` → `"deploy:cloudflare": "npm run build && npx wrangler pages deploy dist --project-name=gestion-mco"` |
| Projet cible | **gestion-mco** (URL : https://gestion-mco.pages.dev) |
| SPA : toutes les routes → `index.html` | `public/_redirects` (copié dans `dist/`) |
| Scripts batch | `deploy-cloudflare.bat`, `deploy-simple.bat`, `deploy-all.bat` (project-name=gestion-mco) |
| Deploy tout (exe + Cloudflare + GitHub + APK) | `DISTRIBUTION/Scripts/Developpeur/deploy-tout.ps1` (étape Cloudflare ajoutée) |

---

## 4. Corrections ponctuelles

| Modification | Fichier(s) |
|-------------|------------|
| Doublon `ImageIcon` supprimé | `VehiclesManager.tsx` |
| Virgule JSON manquante | `mcp.json` (Cursor) |

---

## Où est la version affichée ?

- **Version app :** `package.json` → `version` (utilisée au build dans `dist/version.json` et par Vite).
- **Pas de tags Git** pour 0.1.64, 0.1.65, 0.1.66 : le passage a été fait directement 0.1.63 → 0.1.67 dans ce dépôt.

Pour voir les diffs par fichier (par rapport à un ancien état), utiliser Git :

```bash
git log --oneline
git diff <commit_avant_0.1.67> -- src/
```

Si tu veux un vrai historique par version (0.1.64, 0.1.65, 0.1.66, 0.1.67), il faudrait créer des tags ou des commits dédiés à chaque numéro.
