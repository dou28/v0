# ⚡ COMMENCER ICI - ELECTRON

**Votre application web est prête à devenir un logiciel Windows !**

---

## 🚀 **COMPILATION RAPIDE**

### **Étape 1 : Préparer**

```bash
# Assurez-vous d'être dans le bon dossier
cd "Gestion MCO/gestion-mco"

# Installez les dépendances (si pas encore fait)
npm install
```

### **Étape 2 : Compiler**

#### **Méthode A : Script automatique (recommandé)**

```powershell
.\compiler-windows.ps1
```

#### **Méthode B : Commande manuelle**

```bash
npm run dist:win
```

### **Étape 3 : Récupérer le .exe**

Le fichier sera dans : `release/Gestion Marchand & CO-0.1.0-Setup.exe`

---

## 📚 **DOCUMENTATION COMPLÈTE**

- **Guide complet** : `GUIDE-COMPILATION-EXE.md`
- **Configuration détaillée** : `docs/ELECTRON-CONFIGURATION-COMPLETE.md`
- **Icône d'app** : `build/README-ICON.md`

---

## ⚙️ **CONFIGURATION SUPABASE**

Vos clés Supabase fonctionnent déjà dans l'app desktop ! Rien à changer.

Si vous voulez utiliser des variables d'environnement, créez `.env.production` :

```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=votre_cle_publique_ici
```

---

## 🎨 **AJOUTER UNE ICÔNE (OPTIONNEL)**

1. Créez une image PNG de 512x512 pixels
2. Nommez-la `icon.png`
3. Placez-la dans le dossier `build/`
4. Recompilez

---

## 🧪 **TESTER EN MODE DEV**

```bash
# Terminal 1 : Démarrer le serveur Vite
npm run dev

# Terminal 2 : Lancer Electron
npm run electron
```

Ou en une seule commande :

```bash
npm run electron:dev
```

---

## ❓ **BESOIN D'AIDE ?**

1. **Erreur de compilation** → Voir `GUIDE-COMPILATION-EXE.md` section "Dépannage"
2. **Problème Supabase** → Vérifiez vos clés et la connexion internet
3. **Écran blanc** → Ouvrez DevTools avec `Ctrl+Shift+I`

---

## 🎯 **PROCHAINES ÉTAPES**

1. ✅ **Compilez** : `.\compiler-windows.ps1`
2. ✅ **Testez** : Installez le .exe sur une machine Windows
3. ✅ **Distribuez** : Partagez le fichier avec vos utilisateurs

---

**C'est tout ! Votre app est prête à être compilée ! 🎊**
