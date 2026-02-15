import React, { useEffect } from 'react';
import { useSCI } from '../../contexts/SCIContext';
import SCIDashboard from './SCIDashboard';
import ClientsManager from './ClientsManager';
import VehiclesManager from './VehiclesManager';
import InterventionsManager from './InterventionsManager';
import { Users, Car, Wrench, PaintBucket, BarChart3 } from 'lucide-react';

interface SCIWrapperProps {
  organizationId: string;
  organizationType: string;
  isDarkMode?: boolean;
  onAddTabs?: (tabs: any[]) => void;
  activeTab?: string;
}

/**
 * Wrapper intelligent qui active automatiquement les composants SCI
 * pour les organisations de type "Mécanique et Carrosserie"
 */
const SCIWrapper: React.FC<SCIWrapperProps> = ({ 
  organizationId, 
  organizationType,
  isDarkMode = true,
  onAddTabs,
  activeTab = 'sci-dashboard'
}) => {
  const { setOrganizationId } = useSCI();

  // Définir l'organization_id pour le contexte SCI
  useEffect(() => {
    if (organizationId) {
      setOrganizationId(organizationId);
    }
  }, [organizationId]);

  // Vérifier si c'est une organisation "Mécanique et Carrosserie"
  const isSCIOrganization = organizationType === 'Mécanique et Carrosserie' || 
                           organizationType === 'Mecanique et Carrosserie';

  // Si ce n'est pas une organisation SCI, ne rien afficher
  if (!isSCIOrganization) {
    return null;
  }

  // Définir les onglets SCI
  const sciTabs = [
    { id: 'sci-dashboard', name: 'Tableau de bord', icon: BarChart3 },
    { id: 'sci-clients', name: 'Clients', icon: Users },
    { id: 'sci-vehicules', name: 'Véhicules', icon: Car },
    { id: 'sci-mecanique', name: 'Mécanique', icon: Wrench },
    { id: 'sci-carrosserie', name: 'Carrosserie', icon: PaintBucket },
  ];

  // Notifier le parent des onglets disponibles
  useEffect(() => {
    if (onAddTabs && isSCIOrganization) {
      onAddTabs(sciTabs);
    }
  }, [isSCIOrganization]);

  // Rendu du composant selon l'onglet actif
  const renderContent = () => {
    switch (activeTab) {
      case 'sci-dashboard':
        return <SCIDashboard isDarkMode={isDarkMode} />;
      
      case 'sci-clients':
        return <ClientsManager isDarkMode={isDarkMode} />;
      
      case 'sci-vehicules':
        return <VehiclesManager isDarkMode={isDarkMode} />;
      
      case 'sci-mecanique':
        return <InterventionsManager isDarkMode={isDarkMode} type="mecanique" />;
      
      case 'sci-carrosserie':
        return <InterventionsManager isDarkMode={isDarkMode} type="carrosserie" />;
      
      default:
        return <SCIDashboard isDarkMode={isDarkMode} />;
    }
  };

  return (
    <div className="sci-wrapper">
      {renderContent()}
    </div>
  );
};

export default SCIWrapper;

// Hook pour obtenir les onglets SCI
export const useSCITabs = (organizationType: string) => {
  const isSCIOrganization = organizationType === 'Mécanique et Carrosserie' || 
                           organizationType === 'Mecanique et Carrosserie';

  if (!isSCIOrganization) {
    return [];
  }

  return [
    { id: 'sci-dashboard', name: 'Tableau de bord', icon: BarChart3 },
    { id: 'sci-clients', name: 'Clients', icon: Users },
    { id: 'sci-vehicules', name: 'Véhicules', icon: Car },
    { id: 'sci-mecanique', name: 'Mécanique', icon: Wrench },
    { id: 'sci-carrosserie', name: 'Carrosserie', icon: PaintBucket },
  ];
};
