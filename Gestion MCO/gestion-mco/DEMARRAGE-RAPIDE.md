# 🚀 DÉMARRAGE RAPIDE - GESTION D'ENTREPRISES

## Installation initiale

```powershell
# 1. Installer les dépendances
npm install

# 2. Configurer Google OAuth (optionnel)
# Éditer src/config/google.ts avec votre Client ID
# Ou créer un .env avec VITE_GOOGLE_CLIENT_ID

# 3. Créer la table drive_documents dans Supabase
# Exécuter: supabase-scripts/create-drive-documents-table.sql
```

## Développement

```powershell
# Mode web (React seulement)
npm run dev

# Mode Electron (avec fenêtre native)
npm run electron:dev
```

## Déploiement

```powershell
# 1. Configurer le token GitHub
$env:GH_TOKEN = "ghp_votre_token"

# 2. Déployer (incrémente version + publie sur GitHub)
.\deploy.ps1

# Ou pour une version minor/major:
.\deploy.ps1 minor
.\deploy.ps1 major
```

## Build local (sans publication)

```powershell
# Compiler l'installeur Windows
npm run dist:win

# Résultat dans: release/
```

## Documentation

- **Guide complet:** `GUIDE-FONCTIONNALITES-AVANCEES.md`
- **Résumé implémentation:** `IMPLEMENTATION-COMPLETE.md`
- **Compilation EXE:** `GUIDE-COMPILATION-EXE.md`

## Fonctionnalités

✅ Gestion multi-organisations  
✅ Gestion de flotte de véhicules  
✅ Gestion taxi (multi-compagnies)  
✅ Budget tracking  
✅ Mécanique & Carrosserie  
✅ **Nouveau:** Google Drive (liaison fichiers)  
✅ **Nouveau:** Auto-Update via GitHub  

## Support

Consultez les fichiers de documentation pour plus de détails.
