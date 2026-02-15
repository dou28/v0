import React, { useState, useEffect } from 'react';
import { SCIProvider } from '../contexts/SCIContext';
import { 
  SCIDashboard, 
  ClientsManager, 
  VehiclesManager, 
  InterventionsManager 
} from '../components/SCI';
import { BarChart3, Users, Car, Wrench, PaintBucket } from 'lucide-react';

/**
 * PAGE DE TEST POUR VISUALISER LES COMPOSANTS SCI
 * 
 * Pour y accéder :
 * 1. Lancez l'application : npm run dev
 * 2. Allez sur : http://localhost:5173/test-sci
 */
const TestSCI: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(true);

  // ⚠️ REMPLACEZ CETTE VALEUR PAR VOTRE VRAI organization_id
  const ORGANIZATION_ID = '5e3290a1-c9d9-4585-87ba-b1d526437cd6'; // Exemple : ID de votre organisation SCI

  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: BarChart3 },
    { id: 'clients', name: 'Clients', icon: Users },
    { id: 'vehicules', name: 'Véhicules', icon: Car },
    { id: 'mecanique', name: 'Mécanique', icon: Wrench },
    { id: 'carrosserie', name: 'Carrosserie', icon: PaintBucket },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <SCIDashboard isDarkMode={isDarkMode} />;
      case 'clients':
        return <ClientsManager isDarkMode={isDarkMode} />;
      case 'vehicules':
        return <VehiclesManager isDarkMode={isDarkMode} />;
      case 'mecanique':
        return <InterventionsManager isDarkMode={isDarkMode} type="mecanique" />;
      case 'carrosserie':
        return <InterventionsManager isDarkMode={isDarkMode} type="carrosserie" />;
      default:
        return <SCIDashboard isDarkMode={isDarkMode} />;
    }
  };

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  return (
    <SCIProvider>
      <div 
        className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white p-6"
        style={{ 
          width: '100vw',
          minHeight: '100vh',
          overflow: 'auto'
        }}
      >
        {/* En-tête */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent mb-2">
            🧪 PAGE DE TEST SCI
          </h1>
          <p className="text-slate-300">
            Visualisez tous les composants "Mécanique & Carrosserie"
          </p>
        </div>

        {/* Toggle Mode Clair/Sombre */}
        <div className={`${cardClass} rounded-xl p-4 mb-6 flex items-center justify-between`}>
          <span className="font-medium">Mode sombre</span>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`
              relative w-14 h-7 rounded-full transition-colors duration-300
              ${isDarkMode ? 'bg-purple-500' : 'bg-slate-300'}
            `}
          >
            <div
              className={`
                absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300
                ${isDarkMode ? 'translate-x-7' : 'translate-x-0'}
              `}
            />
          </button>
        </div>

        {/* Navigation */}
        <div className={`${cardClass} rounded-xl p-4 mb-6`}>
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center gap-2 px-6 py-3 rounded-lg transition-all duration-300 font-medium
                    ${isActive 
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/50' 
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenu */}
        <div className="transition-all duration-300">
          {renderContent()}
        </div>

        {/* Instructions */}
        <div className={`${cardClass} rounded-xl p-6 mt-6`}>
          <h3 className="text-xl font-bold mb-4 text-purple-400">📋 Instructions</h3>
          <ol className="space-y-2 text-slate-300">
            <li>1. Cette page montre TOUS les composants SCI</li>
            <li>2. Cliquez sur les onglets en haut pour naviguer</li>
            <li>3. Testez d'ajouter un client, un véhicule, une intervention</li>
            <li>4. Le formulaire d'intervention filtre automatiquement les véhicules par client !</li>
          </ol>
        </div>
      </div>
    </SCIProvider>
  );
};

export default TestSCI;
