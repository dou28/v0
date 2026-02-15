# 🎯 FAITES EXACTEMENT ÇA POUR L'ICÔNE

## ⚠️ IMPORTANT
**Suivez ces étapes DANS L'ORDRE. Ne sautez AUCUNE étape.**

---

## 📋 ÉTAPE 1 : VÉRIFIER L'ICÔNE DANS LE .EXE

### Ouvrez PowerShell et tapez :

```powershell
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
explorer "release\win-unpacked"
```

### Dans la fenêtre qui s'ouvre :

1. **Clic droit** sur `Gestion D'entreprises.exe`
2. Cliquez sur **Propriétés**
3. **Regardez l'icône** en haut à gauche de la fenêtre

### ❓ Quelle icône voyez-vous ?

- **A) 🚕 Un TAXI** → Passez à l'ÉTAPE 2A
- **B) ⚛️ Un ATOME** (Electron) → Passez à l'ÉTAPE 2B

---

## 📋 ÉTAPE 2A : SI VOUS VOYEZ LE TAXI 🚕

**L'icône est bien dans le .exe, c'est juste Windows qui cache.**

### Faites EXACTEMENT ça :

```powershell
# 1. Désinstallez l'application
Paramètres Windows → Applications → Chercher "Gestion" → Désinstaller

# 2. Supprimez le raccourci Bureau
Supprimez le fichier "Gestion D'entreprises.lnk" sur votre Bureau

# 3. Videz le cache d'icônes
taskkill /F /IM explorer.exe
Remove-Item "$env:LOCALAPPDATA\IconCache.db" -Force
Remove-Item "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\iconcache*.db" -Force
Start-Process explorer.exe

# 4. Installez
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
Start-Process "release\Gestion D'entreprises-0.1.6-Setup.exe" -Wait

# 5. REDÉMARREZ WINDOWS
shutdown /r /t 30
```

**Après le redémarrage, l'icône du taxi devrait être visible.**

---

## 📋 ÉTAPE 2B : SI VOUS VOYEZ L'ATOME ⚛️

**L'icône n'est PAS dans le .exe, il faut recompiler.**

### Faites EXACTEMENT ça :

```powershell
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
.\RECOMPILER-AVEC-ICONE.ps1
```

**Attendez que la compilation finisse** (~3-5 minutes)

### Puis vérifiez à nouveau :

```powershell
explorer "release\win-unpacked"
```

**Clic droit** sur `Gestion D'entreprises.exe` → **Propriétés**

### ❓ Maintenant quelle icône voyez-vous ?

- **🚕 TAXI** → Parfait ! Passez à l'ÉTAPE 3
- **⚛️ ATOME** → Le fichier `build\icon.ico` a un problème → Passez à l'ÉTAPE 4

---

## 📋 ÉTAPE 3 : INSTALLER ET REDÉMARRER

**Vous voyez le taxi dans les propriétés du .exe** ✅

```powershell
# 1. Désinstallez l'ancienne version
Paramètres → Applications → "Gestion" → Désinstaller

# 2. Supprimez le raccourci
Supprimez "Gestion D'entreprises.lnk" du Bureau

# 3. Videz le cache
taskkill /F /IM explorer.exe
Remove-Item "$env:LOCALAPPDATA\IconCache.db" -Force
Remove-Item "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\*.db" -Force
Start-Process explorer.exe

# 4. Installez
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
Start-Process "release\Gestion D'entreprises-0.1.6-Setup.exe" -Wait

# 5. REDÉMARREZ WINDOWS (OBLIGATOIRE)
shutdown /r /t 60
```

**Après le redémarrage, vérifiez l'icône sur le Bureau.**

---

## 📋 ÉTAPE 4 : PROBLÈME AVEC L'ICÔNE

**Si vous voyez toujours l'atome après recompilation, le fichier `icon.ico` a un problème.**

### Solution : Recréez l'icône

1. **Allez sur** : https://icoconvert.com/
2. **Uploadez** votre image du taxi (PNG, JPG, peu importe)
3. **Cochez TOUTES les tailles** :
   - ✅ 16x16
   - ✅ 32x32
   - ✅ 48x48
   - ✅ 64x64
   - ✅ 128x128
   - ✅ 256x256
4. **Cliquez sur "Convert ICO"**
5. **Téléchargez** le fichier `.ico`
6. **Remplacez** `build\icon.ico` par ce nouveau fichier
7. **Recompilez** :
   ```powershell
   .\RECOMPILER-AVEC-ICONE.ps1
   ```
8. **Retournez à l'ÉTAPE 1** pour vérifier

---

## 🎯 RÉCAPITULATIF ULTRA-SIMPLE

### Commandes à copier-coller :

**1️⃣ Vérifier l'icône dans le .exe :**
```powershell
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
explorer "release\win-unpacked"
# Puis : Clic droit sur .exe → Propriétés
```

**2️⃣ Si vous voyez l'ATOME, recompiler :**
```powershell
cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
.\RECOMPILER-AVEC-ICONE.ps1
```

**3️⃣ Si vous voyez le TAXI, installer et redémarrer :**
```powershell
# Désinstaller dans Paramètres Windows
# Supprimer le raccourci Bureau
# Puis :
taskkill /F /IM explorer.exe
Remove-Item "$env:LOCALAPPDATA\IconCache.db" -Force
Remove-Item "$env:LOCALAPPDATA\Microsoft\Windows\Explorer\*.db" -Force
Start-Process explorer.exe

cd "E:\Users\dunca\Desktop\Plannings CLIC RDV\Marchand_CO\Appli\gestions flotte\Figma et TRAE\Gestion MCO\gestion-mco"
Start-Process "release\Gestion D'entreprises-0.1.6-Setup.exe" -Wait

shutdown /r /t 60
```

---

## ✅ CHECKLIST FINALE

Après avoir tout fait :

- [ ] J'ai vérifié l'icône dans Propriétés du .exe
- [ ] J'ai vu le TAXI (pas l'atome)
- [ ] J'ai désinstallé l'ancienne version
- [ ] J'ai supprimé le raccourci Bureau
- [ ] J'ai vidé le cache d'icônes
- [ ] J'ai réinstallé
- [ ] J'ai redémarré Windows
- [ ] Après redémarrage, l'icône du taxi est visible

---

## 🚨 SI ÇA NE MARCHE TOUJOURS PAS

**Il y a 3 possibilités :**

1. **Vous n'avez pas redémarré Windows** → Redémarrez !
2. **Le fichier icon.ico est corrompu** → Recréez-le sur icoconvert.com
3. **Windows est têtu** → Utilisez un autre ordinateur pour vérifier

---

*Suivez ce guide EXACTEMENT et ça marchera.*  
*Ne sautez AUCUNE étape.*  
*Le redémarrage Windows est OBLIGATOIRE.*
