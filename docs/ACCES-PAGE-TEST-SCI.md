# 🧪 COMMENT ACCÉDER À LA PAGE DE TEST SCI

## 🎯 MÉTHODE ULTRA-SIMPLE

### **ÉTAPE 1 : Trouvez votre fichier de routes**

Cherchez un fichier qui ressemble à :
- `App.tsx`
- `Router.tsx`
- `Routes.tsx`
- `main.tsx`

---

### **ÉTAPE 2 : Ajoutez l'import**

En haut du fichier, ajoutez :

```typescript
import TestSCI from './pages/TestSCI';
```

---

### **ÉTAPE 3 : Ajoutez la route**

#### **Si vous utilisez React Router :**

```typescript
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TestSCI from './pages/TestSCI';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Vos routes existantes */}
        <Route path="/" element={<Home />} />
        
        {/* NOUVELLE ROUTE DE TEST */}
        <Route path="/test-sci" element={<TestSCI />} />
      </Routes>
    </BrowserRouter>
  );
}
```

#### **Si vous N'utilisez PAS React Router (juste un state) :**

```typescript
import TestSCI from './pages/TestSCI';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  
  if (currentPage === 'test-sci') {
    return <TestSCI />;
  }
  
  // Votre application normale
  return <YourApp />;
}
```

---

### **ÉTAPE 4 : Lancez l'application**

```bash
cd "Gestion MCO/gestion-mco"
npm run dev
```

---

### **ÉTAPE 5 : Ouvrez la page de test**

Dans votre navigateur, allez sur :

```
http://localhost:5173/test-sci
```

**OU** si vous n'avez pas de router, modifiez temporairement votre `App.tsx` pour afficher directement `<TestSCI />` :

```typescript
import TestSCI from './pages/TestSCI';

function App() {
  return <TestSCI />;
}
```

---

## ✅ CE QUE VOUS VERREZ

Une page avec :
- ✅ **5 onglets** : Dashboard, Clients, Véhicules, Mécanique, Carrosserie
- ✅ **Design Glassmorphism** violet/bleu
- ✅ **Graphiques 3D** sur le dashboard
- ✅ **Formulaires interactifs** pour ajouter clients/véhicules/interventions
- ✅ **Filtrage automatique** : Client → Véhicules du client

---

## 🚨 SI ÇA NE FONCTIONNE PAS

### **Erreur : "Cannot find module './pages/TestSCI'"**

**Solution** : Créez le dossier `pages` s'il n'existe pas :

```
Gestion MCO/gestion-mco/src/pages/
```

Et vérifiez que le fichier `TestSCI.tsx` est bien dedans.

---

### **Erreur : "organization_id is null"**

**Solution** : Dans `TestSCI.tsx`, ligne 20, remplacez par VOTRE vrai organization_id :

```typescript
// Trouvez votre organization_id dans Supabase (table organizations)
const ORGANIZATION_ID = 'votre-vrai-id-ici';
```

Pour trouver votre ID :
1. Allez sur Supabase
2. Table `organizations`
3. Copiez l'ID de votre organisation "SCI" ou "Mécanique et Carrosserie"

---

## 🎯 MÉTHODE ENCORE PLUS SIMPLE

**Remplacez temporairement tout votre `App.tsx` par ça :**

```typescript
import React from 'react';
import TestSCI from './pages/TestSCI';

function App() {
  return <TestSCI />;
}

export default App;
```

Puis lancez `npm run dev` et ouvrez `http://localhost:5173`

**Vous verrez directement la page de test ! 🎉**

---

## ✅ MAINTENANT VOUS POUVEZ TESTER

1. ✅ Ajouter un client
2. ✅ Ajouter un véhicule pour ce client
3. ✅ Créer une intervention (mécanique ou carrosserie)
4. ✅ Voir que le véhicule se filtre automatiquement selon le client !
5. ✅ Voir les graphiques 3D sur le dashboard

**Bon test ! 🚀**
