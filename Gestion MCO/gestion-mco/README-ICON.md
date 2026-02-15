# 🎨 Comment créer l'icône correcte pour l'application

## ❌ Problème actuel
Le fichier `build/icon.png` est en réalité un **JPEG**, et le `.ico` généré par PowerShell n'est pas compatible avec NSIS (l'installateur Windows).

## ✅ Solution : Conversion en ligne

### Étape 1 : Allez sur un convertisseur d'icônes
Ouvrez ce site dans votre navigateur :
**https://convertio.co/fr/png-ico/**

ou

**https://www.icoconverter.com/**

### Étape 2 : Uploadez votre image
1. Cliquez sur "Choisir les fichiers"
2. Sélectionnez `build/icon.png` (votre image de taxi bleu)
3. Attendez le téléchargement

### Étape 3 : Configurez la conversion
- **Taille recommandée** : 256x256 pixels (ou "Multiple sizes" pour inclure 16x16, 32x32, 48x48, 256x256)
- **Format de sortie** : ICO (Windows Icon)

### Étape 4 : Convertissez et téléchargez
1. Cliquez sur "Convertir"
2. Téléchargez le fichier `icon.ico` généré

### Étape 5 : Remplacez le fichier
1. **Supprimez** l'ancien fichier : `build/icon.ico`
2. **Copiez** le nouveau `icon.ico` téléchargé dans le dossier `build/`

### Étape 6 : Recompilez
Dans le terminal :
```powershell
npm run dist:win
```

---

## 📝 Résumé des fichiers nécessaires

Dans le dossier `build/` vous devez avoir :
- ✅ `icon.ico` - Icône Windows valide (multiple tailles : 16x16, 32x32, 48x48, 256x256)
- ⚠️ `icon.png` - Gardez-le comme sauvegarde

---

## 🎯 Vérification finale

Une fois la compilation terminée :
1. Vérifiez que le fichier `.exe` a la bonne icône
2. Lancez l'application
3. Si l'icône est correcte : ✅ **Succès !**
4. Si l'icône est toujours incorrecte, rafraîchissez le cache Windows :
   ```powershell
   ie4uinit.exe -show
   ```

---

## 🔧 Alternative : Utiliser un outil de ligne de commande

Si vous préférez automatiser, installez ImageMagick :
```powershell
choco install imagemagick -y
magick convert build/icon.png -define icon:auto-resize=256,128,96,64,48,32,16 build/icon.ico
```
