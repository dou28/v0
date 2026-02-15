# 🚀 GUIDE D'INTÉGRATION SCI DANS LE DASHBOARD

## 📋 RÉSUMÉ

Vous disposez maintenant d'un système complet de gestion pour les organisations de type "Mécanique et Carrosserie" avec :
- ✅ Dashboard avec graphiques 3D
- ✅ Gestion des clients
- ✅ Gestion des véhicules (avec menu déroulant propriétaire)
- ✅ Gestion des interventions (avec formulaire intelligent)
- ✅ Design Glassmorphism 3D (Violet/Bleu)

---

## 🔧 INTÉGRATION DANS VOTRE DASHBOARD

### **ÉTAPE 1 : Envelopper votre App avec le SCIProvider**

Dans votre fichier principal (`App.tsx` ou `main.tsx`), enveloppez votre application avec le `SCIProvider` :

```typescript
import { SCIProvider } from './contexts/SCIContext';

function App() {
  return (
    <SCIProvider>
      {/* Votre application existante */}
    </SCIProvider>
  );
}
```

---

### **ÉTAPE 2 : Détecter le type d'organisation**

Dans votre Dashboard principal, ajoutez une condition pour détecter si l'organisation actuelle est de type "Mécanique et Carrosserie" :

```typescript
import { useSCI } from './contexts/SCIContext';
import { 
  SCIDashboard, 
  ClientsManager, 
  VehiclesManager, 
  InterventionsManager 
} from './components/SCI';

// Dans votre composant Dashboard
const { setOrganizationId } = useSCI();
const [currentOrganization, setCurrentOrganization] = useState<any>(null);

// Quand l'organisation change
useEffect(() => {
  if (currentOrganization) {
    setOrganizationId(currentOrganization.id);
  }
}, [currentOrganization]);

// Détecter si c'est une organisation "Mécanique et Carrosserie"
const isSCIOrganization = currentOrganization?.type === 'Mécanique et Carrosserie';
```

---

### **ÉTAPE 3 : Ajouter les onglets SCI conditionnellement**

Dans votre système d'onglets/menu, ajoutez les onglets SCI seulement si c'est une organisation "Mécanique et Carrosserie" :

```typescript
const tabs = [
  // Vos onglets existants
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  
  // Onglets SCI (conditionnels)
  ...(isSCIOrganization ? [
    { id: 'sci-dashboard', label: 'Tableau de bord SCI', icon: BarChart3 },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'vehicles', label: 'Véhicules', icon: Car },
    { id: 'mecanique', label: 'Mécanique', icon: Wrench },
    { id: 'carrosserie', label: 'Carrosserie', icon: PaintBucket },
  ] : []),
  
  // Vos autres onglets (Google Drive, Quartix, etc.)
  { id: 'quartix', label: 'Quartix', icon: MapPin },
];
```

---

### **ÉTAPE 4 : Afficher les composants selon l'onglet**

Dans votre fonction de rendu, affichez les bons composants :

```typescript
const renderContent = () => {
  switch (activeTab) {
    case 'sci-dashboard':
      return <SCIDashboard isDarkMode={isDarkMode} />;
    
    case 'clients':
      return <ClientsManager isDarkMode={isDarkMode} />;
    
    case 'vehicles':
      return <VehiclesManager isDarkMode={isDarkMode} />;
    
    case 'mecanique':
      return <InterventionsManager isDarkMode={isDarkMode} type="mecanique" />;
    
    case 'carrosserie':
      return <InterventionsManager isDarkMode={isDarkMode} type="carrosserie" />;
    
    // Vos autres cas (Quartix, etc.)
    case 'quartix':
      return <QuartixView />;
    
    default:
      return <YourDefaultDashboard />;
  }
};
```

---

## 📊 EXEMPLE COMPLET D'INTÉGRATION

Voici un exemple complet d'intégration dans votre Dashboard :

```typescript
import React, { useState, useEffect } from 'react';
import { useSCI } from '../contexts/SCIContext';
import { 
  SCIDashboard, 
  ClientsManager, 
  VehiclesManager, 
  InterventionsManager 
} from '../components/SCI';
import { 
  LayoutDashboard, 
  Users, 
  Car, 
  Wrench, 
  PaintBucket, 
  MapPin, 
  BarChart3 
} from 'lucide-react';

interface DashboardProps {
  organizationId: string;
  organizationType: string;
  isDarkMode?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  organizationId, 
  organizationType, 
  isDarkMode = true 
}) => {
  const { setOrganizationId } = useSCI();
  const [activeTab, setActiveTab] = useState('dashboard');

  // Définir l'organization_id pour le contexte SCI
  useEffect(() => {
    setOrganizationId(organizationId);
  }, [organizationId]);

  // Vérifier si c'est une organisation SCI
  const isSCIOrganization = organizationType === 'Mécanique et Carrosserie';

  // Tabs dynamiques
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    
    // Onglets SCI (conditionnels)
    ...(isSCIOrganization ? [
      { id: 'sci-dashboard', label: 'Tableau de bord', icon: BarChart3 },
      { id: 'clients', label: 'Clients', icon: Users },
      { id: 'vehicles', label: 'Véhicules', icon: Car },
      { id: 'mecanique', label: 'Mécanique', icon: Wrench },
      { id: 'carrosserie', label: 'Carrosserie', icon: PaintBucket },
    ] : []),
    
    // Onglet Quartix (toujours visible)
    { id: 'quartix', label: 'Quartix', icon: MapPin },
  ];

  // Rendu du contenu
  const renderContent = () => {
    if (isSCIOrganization) {
      switch (activeTab) {
        case 'sci-dashboard':
          return <SCIDashboard isDarkMode={isDarkMode} />;
        case 'clients':
          return <ClientsManager isDarkMode={isDarkMode} />;
        case 'vehicles':
          return <VehiclesManager isDarkMode={isDarkMode} />;
        case 'mecanique':
          return <InterventionsManager isDarkMode={isDarkMode} type="mecanique" />;
        case 'carrosserie':
          return <InterventionsManager isDarkMode={isDarkMode} type="carrosserie" />;
      }
    }

    // Contenu par défaut (votre dashboard actuel)
    switch (activeTab) {
      case 'dashboard':
        return <YourDefaultDashboard />;
      case 'quartix':
        return <QuartixView />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <div className="flex gap-2 p-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300
                ${activeTab === tab.id 
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white' 
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }
              `}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenu */}
      <div className="p-6">
        {renderContent()}
      </div>
    </div>
  );
};

export default Dashboard;
```

---

## ✅ CHECKLIST D'INTÉGRATION

- [ ] Script SQL exécuté (`ADD-ORGANIZATION-ID-MCO.sql`)
- [ ] Tables renommées en `_sci` (`RENAME-MCO-TO-SCI.sql`)
- [ ] `SCIProvider` ajouté dans `App.tsx`
- [ ] Détection du type d'organisation implementée
- [ ] Onglets SCI ajoutés conditionnellement
- [ ] Composants SCI importés et utilisés
- [ ] Test avec une organisation "Mécanique et Carrosserie"
- [ ] Test que Quartix et Google Drive fonctionnent toujours

---

## 🎯 POINTS IMPORTANTS

### **Isolation totale**
- ✅ Les composants SCI sont dans `/components/SCI/`
- ✅ Le contexte SCI est séparé du reste
- ✅ Aucun impact sur Quartix ou Google Drive

### **Filtrage automatique par organization_id**
- ✅ Les données sont automatiquement filtrées par organisation
- ✅ Chaque organisation voit uniquement ses propres données

### **Formulaire intelligent**
- ✅ Sélection Client → Filtre automatiquement les véhicules
- ✅ Calcul automatique du total : `(Temps × Taux) + Prix pièces`

### **Design cohérent**
- ✅ Glassmorphism 3D sur tous les composants
- ✅ Dégradés Violet/Bleu partout
- ✅ Support du mode clair/sombre

---

## 🚀 PROCHAINES ÉTAPES

1. **Testez** avec une organisation de type "Mécanique et Carrosserie"
2. **Créez** quelques clients de test
3. **Ajoutez** des véhicules pour ces clients
4. **Créez** des interventions (mécanique/carrosserie)
5. **Vérifiez** que les graphiques 3D s'affichent correctement

---

## 💡 SUPPORT

Si vous rencontrez un problème :
1. Vérifiez que `organization_id` est bien défini dans le contexte
2. Vérifiez que les tables `_sci` existent dans Supabase
3. Ouvrez la console (F12) pour voir les erreurs éventuelles

**Bon lancement ! 🎊**
