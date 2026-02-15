# 🖥️ GUIDE DE COMPILATION EN APPLICATION WINDOWS (.EXE)

**Date** : 11 janvier 2026  
**Application** : Gestion Marchand & CO  
**Plateforme cible** : Windows 10/11 (x64)

---

## ✅ **ÉTAPES DE COMPILATION**

### 1️⃣ **Préparation**

Avant de compiler, assurez-vous d'avoir :

```bash
# Vérifier Node.js (version 18+)
node --version

# Vérifier npm
npm --version

# Installer toutes les dépendances
npm install
```

---

### 2️⃣ **Configuration Supabase**

**IMPORTANT** : Les clés Supabase doivent être accessibles dans l'application desktop.

#### **Option A : Hardcoder les clés (pour distribution interne)**

Modifiez `src/lib/supabase.ts` ou `src/utils/supabase/client.tsx` :

```typescript
const supabaseUrl = 'https://pqfatdcrzmvqlolnmxkb.supabase.co';
const supabaseKey = 'votre_cle_publique_anon_ici';

export const supabase = createClient(supabaseUrl, supabaseKey);
```

#### **Option B : Variables d'environnement (recommandé)**

1. **Créez un fichier `.env.production`** :

```env
VITE_SUPABASE_URL=https://pqfatdcrzmvqlolnmxkb.supabase.co
VITE_SUPABASE_ANON_KEY=votre_cle_publique_anon_ici
```

2. **Utilisez dans le code** :

```typescript
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
```

---

### 3️⃣ **Ajouter une icône (optionnel mais recommandé)**

1. **Créez une icône** 512x512 pixels en PNG
2. **Placez-la dans** `build/icon.png`
3. L'installateur l'utilisera automatiquement

---

### 4️⃣ **Compiler l'application**

#### **🚀 Compilation rapide (production)**

```bash
npm run dist
```

Ou spécifiquement pour Windows :

```bash
npm run dist:win
```

#### **📦 Résultat**

Le fichier `.exe` sera généré dans le dossier **`release/`** :

```
release/
├── Gestion Marchand & CO-0.1.0-Setup.exe  ← Installateur Windows
└── win-unpacked/                          ← Version non packagée
    ├── Gestion Marchand & CO.exe
    └── resources/
```

---

### 5️⃣ **Tester l'application avant compilation**

#### **Mode développement avec Electron**

```bash
# Terminal 1 : Démarrer Vite
npm run dev

# Terminal 2 : Démarrer Electron
npm run electron
```

Ou en une seule commande :

```bash
npm run electron:dev
```

---

## 🔧 **CONFIGURATION AVANCÉE**

### **Modifier les paramètres de la fenêtre**

Éditez `electron-main.js` :

```javascript
const mainWindow = new BrowserWindow({
  width: 1920,          // Largeur
  height: 1080,         // Hauteur
  minWidth: 1280,       // Largeur minimale
  minHeight: 720,       // Hauteur minimale
  backgroundColor: '#1a0b2e',  // Couleur de fond
  // ... autres options
});
```

### **Changer le nom de l'application**

Éditez `package.json` :

```json
{
  "name": "Votre Nom d'Application",
  "version": "1.0.0",
  "build": {
    "appId": "com.votrecompagnie.app",
    "productName": "Votre Nom d'Application"
  }
}
```

---

## 🛡️ **SÉCURITÉ SUPABASE**

### ✅ **Bonnes pratiques**

1. **Utilisez uniquement la clé publique (anon key)** dans le code client
2. **Ne jamais inclure la clé secrète (service_role key)** dans l'application
3. **Configurez les RLS (Row Level Security)** dans Supabase
4. **Limitez les permissions** pour la clé publique

### ⚙️ **Row Level Security (RLS)**

Assurez-vous que toutes vos tables ont des politiques RLS :

```sql
-- Exemple : Utilisateurs ne voient que leurs organisations
CREATE POLICY "Users can view their organizations"
ON organizations FOR SELECT
USING (
  id IN (
    SELECT organization_id 
    FROM organization_members 
    WHERE user_id = auth.uid()
  )
);
```

---

## 📊 **TAILLE DE L'APPLICATION**

| Composant | Taille approximative |
|-----------|---------------------|
| **Application** | ~150 MB |
| **Installateur** | ~80 MB |
| **Décompressé** | ~200 MB |

---

## 🚀 **DISTRIBUTION**

### **Option 1 : Partage direct du .exe**

Envoyez le fichier `release/Gestion Marchand & CO-0.1.0-Setup.exe` :
- ✅ Installateur Windows standard
- ✅ Création de raccourcis automatique
- ✅ Désinstallation via Panneau de configuration

### **Option 2 : Version portable**

Utilisez le dossier `win-unpacked/` :
- ✅ Pas d'installation requise
- ✅ Exécutable directement
- ⚠️ Plus volumineux (tous les fichiers)

### **Option 3 : Hébergement**

1. **GitHub Releases** : Uploadez le `.exe`
2. **Site web** : Lien de téléchargement direct
3. **Réseau interne** : Partage sur serveur d'entreprise

---

## ❓ **DÉPANNAGE**

### **Problème : "Application is not responding"**

**Cause** : Connexion Supabase lente ou bloquée  
**Solution** : Vérifiez la connexion internet et les clés Supabase

### **Problème : Écran blanc au démarrage**

**Cause** : Erreur de chargement des assets  
**Solution** : Vérifiez que `base: './'` est dans `vite.config.ts`

### **Problème : Erreur de certificat Windows**

**Cause** : Application non signée  
**Solution** : Pour une distribution publique, signez l'application avec un certificat Code Signing

### **Problème : Antivirus bloque l'application**

**Cause** : Application non signée détectée comme suspecte  
**Solution** : 
1. Signez l'application (recommandé)
2. Ou ajoutez une exception dans l'antivirus

---

## 📝 **COMMANDES UTILES**

```bash
# Développement
npm run dev                    # Démarrer Vite dev server
npm run electron              # Lancer Electron seul
npm run electron:dev          # Dev avec hot-reload

# Build
npm run build                 # Build web uniquement
npm run dist                  # Build + Electron (toutes plateformes)
npm run dist:win              # Build Windows uniquement
npm run dist:mac              # Build macOS uniquement
npm run dist:linux            # Build Linux uniquement

# Nettoyage
npm run clean                 # Nettoyer les builds
rm -rf release                # Supprimer les anciennes releases
```

---

## 🎯 **PROCHAINES ÉTAPES**

Après compilation réussie :

1. ✅ **Testez l'installateur** sur une machine Windows propre
2. ✅ **Vérifiez la connexion Supabase** dans l'app installée
3. ✅ **Testez toutes les fonctionnalités** (CRUD, auth, etc.)
4. ✅ **Distribuez à vos utilisateurs** via le canal choisi

---

## 📞 **SUPPORT**

En cas de problème :
1. Vérifiez les logs Electron (DevTools : Ctrl+Shift+I)
2. Consultez la console (`electron-main.js` logs)
3. Vérifiez les logs Supabase (Dashboard)

---

**✅ CONFIGURATION ELECTRON COMPLÈTE ET FONCTIONNELLE !**

Votre application web est maintenant prête à être compilée en logiciel Windows natif.
