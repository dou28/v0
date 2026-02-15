# 🎨 Icônes PWA requises

Pour que votre application soit installable en tant que PWA (Progressive Web App) sur Android et iOS, vous devez créer les icônes suivantes dans le dossier `public/` :

## Icônes requises

1. **icon-192.png** : Icône 192x192 pixels
2. **icon-512.png** : Icône 512x512 pixels

## Format des icônes

- **Format** : PNG avec transparence
- **Taille** : 192x192px et 512x512px
- **Couleur de fond** : Recommandé avec fond (ou transparent)
- **Couleur principale** : Bleu #0A68F1 (couleur thème de l'app)

## Comment créer les icônes

### Option 1 : Utiliser l'icône Electron existante

Si vous avez déjà une icône dans `build/icon.ico` ou `build/icon.png` :

```bash
# Sur Windows, vous pouvez utiliser ImageMagick ou un outil en ligne
# Convertir build/icon.png en 192x192 et 512x512
```

### Option 2 : Créer depuis zéro

1. Créez un logo carré (512x512px minimum)
2. Redimensionnez en 192x192px et 512x512px
3. Sauvegardez dans `public/` :
   - `public/icon-192.png`
   - `public/icon-512.png`

### Option 3 : Utiliser un générateur en ligne

- https://www.pwabuilder.com/imageGenerator
- https://realfavicongenerator.net/
- https://favicon.io/

## Vérification

Une fois les icônes créées, vérifiez qu'elles sont accessibles :

- `https://votre-domaine.vercel.app/icon-192.png`
- `https://votre-domaine.vercel.app/icon-512.png`

L'application devrait maintenant être installable en tant que PWA !
