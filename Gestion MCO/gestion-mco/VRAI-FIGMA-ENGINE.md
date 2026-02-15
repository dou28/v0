# 🎨 **VRAI FIGMA ENGINE**

## ✅ **RECONSTRUCTION COMPLÈTE**

### **Ancien système supprimé :**
- ❌ Menus textuels
- ❌ Commandes par texte
- ❌ Boutons de contexte

### **Nouveau système implémenté :**
- ✅ Drag & Drop libre
- ✅ Panneau de propriétés latéral
- ✅ Auto-save CSS
- ✅ Interface visuelle (comme Figma)

---

## 🖱️ **DRAG & DROP LIBRE**

### **Activation : `Alt + D`**

**Comportement** :
```typescript
// Au survol : Surlignage bleu de l'élément
// Au clic : Sélection + Panneau de propriétés
// Au drag : Déplacement libre de l'élément
```

### **Transformation automatique :**
```typescript
// L'élément devient fixed pour un déplacement total
element.style.position = 'fixed';
element.style.top = `${newTop}px`;
element.style.left = `${newLeft}px`;
```

### **Surlignage en temps réel :**
```typescript
// Overlay bleu qui suit votre souris
overlay.style.border = '2px solid #3b82f6';
overlay.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
```

---

## 💾 **AUTO-SAVE CSS**

### **Déclenchement automatique :**
```typescript
// Quand vous lâchez un élément après drag
handleMouseUp() {
  this.saveElementStyle(element);
}
```

### **Sauvegarde dans localStorage :**
```typescript
const styleData = {
  selector: '#user-menu', // ou .class-name
  top: '100px',
  left: '200px',
  backgroundColor: '#111827',
  borderRadius: '8px',
  fontSize: '14px'
};

localStorage.setItem('figma-styles', JSON.stringify(styleData));
```

### **Génération CSS :**
```css
/* Généré automatiquement et affiché dans la console */
#user-menu {
  position: fixed;
  top: 100px;
  left: 200px;
  background-color: #111827;
  border-radius: 8px;
  font-size: 14px;
}
```

---

## 🎛️ **PANNEAU DE PROPRIÉTÉS**

### **Position : Droite de l'écran (320px)**

**Design** :
- Background : `#1f2937` (Dark Gray)
- Header : `#111827` avec titre bleu
- Z-Index : `100000000` (au-dessus de tout)

### **Contrôles disponibles :**

#### **1. Couleur de fond**
```typescript
<input type="color" />
// Change backgroundColor en temps réel
```

#### **2. Arrondi (Border Radius)**
```typescript
<input type="range" min="0" max="50" />
// 0px → 50px
```

#### **3. Taille de police**
```typescript
<input type="range" min="10" max="48" />
// 10px → 48px
```

#### **4. Padding**
```typescript
<input type="range" min="0" max="100" />
// 0px → 100px
```

#### **5. Opacité**
```typescript
<input type="range" min="0" max="1" step="0.01" />
// 0 → 1 (transparent → opaque)
```

#### **6. Position (si fixed)**
```typescript
<input type="range" min="0" max="windowHeight" />
// Top : 0 → hauteur fenêtre
<input type="range" min="0" max="windowWidth" />
// Left : 0 → largeur fenêtre
```

### **Bouton Sauvegarder :**
```typescript
💾 Sauvegarder les styles
// Vert : #10b981
// Enregistre dans localStorage
// Affiche le CSS dans la console
```

---

## 🎯 **UTILISATION**

### **Étape 1 : Activation**
```
Appuyez sur Alt + D
→ Curseur devient une croix ✚
→ Indicateur apparaît en haut
```

### **Étape 2 : Sélection**
```
Survolez un élément → Surlignage bleu
Cliquez → Panneau de propriétés s'ouvre à droite
```

### **Étape 3 : Modification**
```typescript
// Option A : Drag & Drop
Maintenez clic + Glissez → L'élément se déplace
Lâchez → Auto-save ✅

// Option B : Panneau
Ajustez les curseurs → Modifications en temps réel
Cliquez "💾 Sauvegarder" → Enregistré
```

### **Étape 4 : Désactivation**
```
Alt + D (toggle) ou Échap
→ Mode normal
→ Panneau se ferme
```

---

## 🔧 **FONCTIONS PRINCIPALES**

### **1. `activate()`**
```typescript
// Active le mode Figma
- Curseur → crosshair
- Écoute les clics
- Surlignage actif
```

### **2. `handleMouseDown()`**
```typescript
// Démarre le drag
- Rend l'élément fixed
- Calcule l'offset de la souris
- Z-index → 99999999
```

### **3. `handleMouseMove()`**
```typescript
// Pendant le drag
- Met à jour top/left en temps réel
- OU surligne l'élément survolé
```

### **4. `handleMouseUp()`**
```typescript
// Fin du drag
- Auto-save CSS
- Réinitialise le curseur
```

### **5. `showPropertyPanel()`**
```typescript
// Affiche le panneau à droite
- Lit les styles actuels
- Crée les curseurs
- Bouton save
```

### **6. `saveElementStyle()`**
```typescript
// Sauvegarde automatique
- localStorage
- Console log du CSS
- Toast de confirmation
```

---

## 🎨 **DESIGN DU PANNEAU**

```
┌─────────────────────────────────┐
│ div.button                    ✖ │ ← Header (bleu)
├─────────────────────────────────┤
│                                 │
│  Couleur de fond                │
│  ┌─────────────────────────┐   │ ← Color picker
│  │         #111827         │   │
│  └─────────────────────────┘   │
│                                 │
│  Arrondi (Border Radius)   8px  │
│  ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░   │ ← Slider
│                                 │
│  Taille de police         14px  │
│  ▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░   │
│                                 │
│  Padding                  12px  │
│  ▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░   │
│                                 │
│  Opacité                   1.0  │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓   │
│                                 │
│  ┌───────────────────────────┐ │
│  │ 💾 Sauvegarder les styles│ │ ← Bouton vert
│  └───────────────────────────┘ │
│                                 │
└─────────────────────────────────┘
```

---

## 📊 **DÉTECTION D'ÉLÉMENT**

### **Sélecteur intelligent :**
```typescript
getElementSelector(element) {
  // Priorité 1 : ID
  if (element.id) return `#${element.id}`;
  
  // Priorité 2 : Classes (max 2)
  if (element.classList.length > 0) 
    return `.${classes.join('.')}`;
  
  // Priorité 3 : Tag
  return element.tagName.toLowerCase();
}
```

**Exemples** :
- `#user-menu`
- `.bg-slate-900.rounded-lg`
- `button`

---

## 💡 **INDICATEURS VISUELS**

### **Message flottant (top center) :**
```typescript
// Au début
"Mode Figma activé (Alt+D pour quitter)"

// Après save
"✅ Style sauvegardé pour #user-menu"

// Design
- Background : #1f2937
- Color : white
- Shadow : rgba(0,0,0,0.5)
- Auto-disparition : 3s
```

---

## 🚀 **INTÉGRATION**

**Déjà fait dans `App.tsx` :**
```typescript
import { initFigmaEngine } from './utils/FigmaEngine';

useEffect(() => {
  initFigmaEngine();
}, []);
```

**Activation :**
```
Alt + D n'importe où dans l'application
```

---

## 📋 **WORKFLOW COMPLET**

### **Scénario : Repositionner le UserMenu**

```
1. Alt + D → Activation
2. Survoler le UserMenu → Surlignage bleu
3. Cliquer → Panneau s'ouvre à droite
4. Glisser le menu vers le bas → Déplacement libre
5. Lâcher → Auto-save ✅
6. Console affiche :
   #user-menu {
     position: fixed;
     top: 150px;
     left: 20px;
   }
7. Échap → Désactivation
```

---

## 🔒 **SÉCURITÉ**

### **Z-Index hiérarchie :**
```typescript
Élément en drag    : 99999999
Panneau propriétés : 100000000  ← Toujours visible
Overlay surligné   : 99999998
```

### **Event Propagation :**
```typescript
e.preventDefault();
e.stopPropagation();
// Empêche les clics d'affecter les éléments en dessous
```

---

## 🎯 **CAS D'USAGE**

### **1. Déplacer un menu**
```
Alt+D → Glisser → Lâcher → Save
```

### **2. Changer une couleur**
```
Alt+D → Cliquer → Color picker → Save
```

### **3. Ajuster une taille**
```
Alt+D → Cliquer → Slider fontSize → Save
```

### **4. Tout ajuster**
```
Alt+D → Cliquer → Tous les curseurs → Save
→ CSS complet généré
```

---

**Le Vrai Figma Engine est opérationnel ! 🎨✅**

**Raccourcis** :
- `Alt + D` : Toggle mode Figma
- `Échap` : Quitter
- Clic : Sélectionner
- Drag : Déplacer
