import React, { useState, useEffect, useRef } from 'react';
import { SCIProvider, useSCI } from '../contexts/SCIContext';
import { supabase } from '../lib/supabase';
import { 
  LayoutDashboard, 
  Car, 
  Wrench, 
  PaintBucket, 
  Users, 
  StickyNote,
  DollarSign,
  HardHat,
  FileText,
  Search,
  Bell
} from 'lucide-react';
import SCIDashboard from './SCI/SCIDashboard';
import ClientsManager from './SCI/ClientsManager';
import VehiclesManager from './SCI/VehiclesManager';
import InterventionsManager from './SCI/InterventionsManager';
import DepensesManager from './SCI/DepensesManager';
import TechniciensManager from './SCI/TechniciensManager';
import HistoriqueTechnicien from './SCI/HistoriqueTechnicien';
import GrilleTarifaireCarrosserie from './SCI/GrilleTarifaireCarrosserie';
import { NotesManager } from './NotesManager';
import { UserMenu } from './UserMenu';
import { MyAccount } from './MyAccount';
import { Settings } from './Settings';
import { UserManagement } from './UserManagement';
import { EditModePage } from './EditModePage';
import { formatTitleCase, formatNomFamille } from '@/utils/formatters';
import { HistoryPage } from './HistoryPage';
import { AccessManagementPage } from './AccessManagementPage';
import { OnlineUsersPage } from './OnlineUsersPage';
import { NotificationsPanel } from './NotificationsPanel';
import { AnimatePresence } from 'motion/react';

interface MecaniqueCarrosserieDashboardProps {
  organizationId: string;
  organizationName: string;
  userEmail: string;
  userRole?: string;
  onLogout: () => void;
  onBackToOrgs?: () => void;
  isDarkMode?: boolean;
}

type View = 'dashboard' | 'vehicules' | 'mecanique' | 'carrosserie' | 'clients' | 'depenses' | 'notes' | 'techniciens' | 'historique-technicien' | 'grille-tarifaire-carrosserie' | 'my-account' | 'settings' | 'user-management' | 'edit-mode' | 'history' | 'access' | 'online-users';

const MecaniqueCarrosserieDashboardInner: React.FC<MecaniqueCarrosserieDashboardProps> = ({
  organizationId,
  organizationName,
  userEmail,
  userRole = 'user',
  onLogout,
  onBackToOrgs,
  isDarkMode = true
}) => {
  const { setOrganizationId, clients, vehicles, interventions, techniciens } = useSCI();
  const storedMcoView = (() => {
    try {
      const s = localStorage.getItem("mco_dashboard_last_view");
      if (s && ["dashboard", "vehicules", "mecanique", "carrosserie", "clients", "depenses", "notes", "techniciens", "historique-technicien", "grille-tarifaire-carrosserie", "my-account", "settings", "user-management", "edit-mode", "history", "access", "online-users"].includes(s)) return s as View;
    } catch { /* ignore */ }
    return "dashboard";
  })();
  const [activeView, setActiveViewState] = useState<View>(storedMcoView);
  const setActiveView = (v: View) => {
    setActiveViewState(v);
    try { localStorage.setItem("mco_dashboard_last_view", v); } catch { /* ignore */ }
  };
  const [selectedTechnicienId, setSelectedTechnicienId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fermer les résultats de recherche si on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };

    if (showSearchResults) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSearchResults]);

  // Récupérer le nom de l'utilisateur
  useEffect(() => {
    const fetchUserName = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('name')
            .eq('id', user.id)
            .single();
          
          if (profile?.name) {
            setUserName(profile.name);
          } else {
            setUserName(userEmail.split('@')[0]);
          }
        }
      } catch (error) {
        console.error('Erreur récupération nom:', error);
        setUserName(userEmail.split('@')[0]);
      }
    };
    fetchUserName();
  }, [userEmail]);

  useEffect(() => {
    setOrganizationId(organizationId);
  }, [organizationId]);

  // Fonction de recherche
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const searchLower = searchTerm.toLowerCase();
    const results: any[] = [];

    // Recherche dans les clients
    clients.forEach(client => {
      const match = 
        client.nom?.toLowerCase().includes(searchLower) ||
        client.prenom?.toLowerCase().includes(searchLower) ||
        client.entreprise?.toLowerCase().includes(searchLower) ||
        client.email?.toLowerCase().includes(searchLower) ||
        client.telephone?.toLowerCase().includes(searchLower);
      
      if (match) {
        results.push({
          type: 'client',
          id: client.id,
          title: client.entreprise ? formatTitleCase(client.entreprise) : `${formatTitleCase(client.prenom || '')} ${formatNomFamille(client.nom)}`.trim(),
          subtitle: client.entreprise ? 'Professionnel' : 'Particulier',
          view: 'clients' as View
        });
      }
    });

    // Recherche dans les véhicules
    vehicles.forEach(vehicle => {
      const match = 
        vehicle.immatriculation?.toLowerCase().includes(searchLower) ||
        vehicle.marque?.toLowerCase().includes(searchLower) ||
        vehicle.modele?.toLowerCase().includes(searchLower);
      
      if (match) {
        results.push({
          type: 'vehicule',
          id: vehicle.id,
          title: `${vehicle.immatriculation} - ${vehicle.marque} ${vehicle.modele}`,
          subtitle: 'Véhicule',
          view: 'vehicules' as View
        });
      }
    });

    // Recherche dans les interventions
    interventions.forEach(intervention => {
      const match = intervention.descriptif?.toLowerCase().includes(searchLower);
      
      if (match) {
        const client = clients.find(c => c.id === intervention.client_id);
        const vehicle = vehicles.find(v => v.id === intervention.vehicule_id);
        results.push({
          type: 'intervention',
          id: intervention.id,
          title: intervention.descriptif.substring(0, 50) + (intervention.descriptif.length > 50 ? '...' : ''),
          subtitle: `${client?.nom || 'Client'} - ${vehicle?.immatriculation || 'Véhicule'}`,
          view: intervention.type === 'mecanique' ? 'mecanique' as View : 'carrosserie' as View
        });
      }
    });

    // Recherche dans les techniciens
    techniciens.forEach(technicien => {
      const match = 
        technicien.nom?.toLowerCase().includes(searchLower) ||
        technicien.prenom?.toLowerCase().includes(searchLower);
      
      if (match) {
        results.push({
          type: 'technicien',
          id: technicien.id,
          title: `${technicien.nom} ${technicien.prenom || ''}`.trim(),
          subtitle: technicien.type === 'mecanique' ? 'Mécanique' : 'Carrosserie',
          view: 'historique-technicien' as View,
          technicienId: technicien.id
        });
      }
    });

    setSearchResults(results);
    setShowSearchResults(results.length > 0);
  }, [searchTerm, clients, vehicles, interventions, techniciens]);

  const menuItems = [
    { id: 'dashboard' as View, label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'vehicules' as View, label: 'Véhicules', icon: Car },
    { id: 'mecanique' as View, label: 'Mécanique', icon: Wrench },
    { id: 'carrosserie' as View, label: 'Carrosserie', icon: PaintBucket },
    { id: 'clients' as View, label: 'Clients', icon: Users },
    { id: 'depenses' as View, label: 'Dépenses', icon: DollarSign },
    { id: 'notes' as View, label: 'Notes', icon: StickyNote },
    { id: 'techniciens' as View, label: 'Techniciens', icon: HardHat },
    { id: 'grille-tarifaire-carrosserie' as View, label: 'Grille tarifaire carrosserie', icon: FileText },
  ];

  const renderContent = () => {
    switch (activeView) {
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
      case 'depenses':
        return <DepensesManager isDarkMode={isDarkMode} />;
      case 'notes':
        return <NotesManager />;
      case 'techniciens':
        return <TechniciensManager isDarkMode={isDarkMode} />;
      case 'historique-technicien':
        return selectedTechnicienId ? (
          <HistoriqueTechnicien 
            technicienId={selectedTechnicienId} 
            isDarkMode={isDarkMode}
            onBack={() => {
              setActiveView('techniciens');
              setSelectedTechnicienId(null);
            }}
          />
        ) : (
          <div className={`${cardClass} rounded-2xl p-6 shadow-2xl`}>
            <p className={textClass}>Aucun technicien sélectionné</p>
          </div>
        );
      case 'grille-tarifaire-carrosserie':
        return <GrilleTarifaireCarrosserie isDarkMode={isDarkMode} />;
      case 'my-account':
        return <MyAccount />;
      case 'settings':
        return <Settings />;
      case 'user-management':
        return <UserManagement />;
      case 'edit-mode':
        return <EditModePage />;
      case 'history':
        return <HistoryPage />;
      case 'access':
        return <AccessManagementPage />;
      case 'online-users':
        return <OnlineUsersPage />;
      default:
        return <SCIDashboard isDarkMode={isDarkMode} />;
    }
  };

  const bgClass = isDarkMode 
    ? 'bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900' 
    : 'bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50';

  const sidebarClass = isDarkMode
    ? 'bg-gradient-to-b from-purple-900/20 via-purple-800/10 to-purple-900/20 backdrop-blur-2xl border-r border-purple-500/30 shadow-2xl shadow-purple-900/50'
    : 'bg-white/80 backdrop-blur-xl border-r border-purple-300/50 shadow-2xl';

  const cardClass = isDarkMode
    ? 'bg-white/5 backdrop-blur-xl border border-purple-500/30'
    : 'bg-white/80 backdrop-blur-xl border border-purple-300/50';

  const textClass = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMutedClass = isDarkMode ? 'text-slate-300' : 'text-slate-600';

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div 
      className={`${bgClass} flex overflow-x-hidden ${isAndroid ? '' : 'overflow-hidden'}`}
      style={{
        position: isAndroid ? 'relative' : 'fixed',
        top: isAndroid ? 'auto' : 0,
        left: isAndroid ? 'auto' : 0,
        width: '100%',
        height: isAndroid ? 'auto' : '100vh',
        minHeight: isAndroid ? '100vh' : '100vh',
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
        overflowY: isAndroid ? 'visible' : 'hidden',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y'
      }}
    >
      {/* Sidebar - Fixe à gauche avec scroll et Glassmorphism */}
      <aside className={`w-64 ${sidebarClass} flex flex-col h-full overflow-hidden flex-shrink-0`}>
        {/* Logo - Fixe en haut */}
        <div className="p-6 border-b border-purple-500/20 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                MCO
              </h1>
              <p className={`text-xs ${textMutedClass}`}>Mécanique & Carrosserie</p>
            </div>
          </div>
        </div>

        {/* Menu Items - Scrollable avec padding pour le scroll */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto min-h-0 scrollbar-thin scrollbar-thumb-purple-500/30 scrollbar-track-transparent">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                  ${isActive 
                    ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/50' 
                    : `${textClass} hover:bg-white/10 hover:text-white`
                  }
                `}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Section - Fixe en bas avec Glassmorphism */}
        <div className="p-4 border-t border-purple-500/20 flex-shrink-0 mt-auto">
          <div className={`bg-white/10 backdrop-blur-xl border border-purple-500/30 rounded-xl p-3 shadow-lg`}>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow-lg shadow-purple-500/50">
                {(userName || userEmail).charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`font-medium ${textClass} truncate`}>
                  {userName || userEmail.split('@')[0]}
                </div>
                <div className={`text-xs ${textMutedClass} truncate`}>
                  {userEmail}
                </div>
                <div className={`text-xs ${textMutedClass} mt-1`}>
                  {userRole === 'admin' ? '👑 Administrateur' : userRole === 'manager' ? '⭐ Manager' : '👤 Utilisateur'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content - Prend tout l'espace restant avec scroll */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden h-full">
        {/* Barre d'actions en haut du contenu - Discrète avec Glassmorphism */}
        <div className={`bg-white/5 backdrop-blur-xl border-b border-purple-500/20 flex-shrink-0 px-6 py-3 relative z-10`}>
          <div className="flex items-center justify-between">
            {/* Title */}
            <div>
              <h2 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                {organizationName}
              </h2>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative" ref={searchRef}>
                <div className={`bg-white/10 backdrop-blur-xl border border-purple-500/30 rounded-lg px-4 py-2 flex items-center gap-2 w-64`}>
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Rechercher (client, véhicule, intervention, technicien)..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => searchTerm.length >= 2 && setShowSearchResults(true)}
                    className="bg-transparent border-none outline-none flex-1 text-sm text-white placeholder:text-slate-400"
                  />
                </div>

                {/* Résultats de recherche */}
                {showSearchResults && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 mt-2 w-96 bg-white/10 backdrop-blur-2xl border border-purple-500/30 rounded-xl shadow-2xl max-h-96 overflow-y-auto" style={{ position: 'absolute', zIndex: 999999 }}>
                    <div className="p-2">
                      {searchResults.map((result, index) => {
                        const Icon = result.type === 'client' ? Users : 
                                    result.type === 'vehicule' ? Car :
                                    result.type === 'technicien' ? HardHat : Wrench;
                        return (
                          <button
                            key={`${result.type}-${result.id}-${index}`}
                            onClick={() => {
                              if (result.view === 'historique-technicien' && result.technicienId) {
                                setSelectedTechnicienId(result.technicienId);
                              }
                              setActiveView(result.view);
                              setSearchTerm('');
                              setShowSearchResults(false);
                            }}
                            className="w-full px-4 py-3 rounded-lg hover:bg-white/20 transition-all duration-200 text-left flex items-start gap-3 group"
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                              result.type === 'client' ? 'bg-blue-500/20 text-blue-400' :
                              result.type === 'vehicule' ? 'bg-green-500/20 text-green-400' :
                              result.type === 'technicien' ? 'bg-purple-500/20 text-purple-400' :
                              'bg-orange-500/20 text-orange-400'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-white group-hover:text-purple-300 transition-colors truncate">
                                {result.title}
                              </div>
                              <div className="text-xs text-slate-400 mt-0.5">
                                {result.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Notifications */}
              <NotificationsPanel 
                organizationId={organizationId}
                userRole={userRole}
              />

              {/* User Menu */}
              <UserMenu
                userName={userName || userEmail.split('@')[0]}
                userEmail={userEmail}
                userRole={userRole as 'admin' | 'manager' | 'user'}
                notificationCount={3}
                onMyAccount={() => setActiveView('my-account')}
                onEditMode={() => setActiveView('edit-mode')}
                onUserManagement={() => setActiveView('user-management')}
                onSettings={() => setActiveView('settings')}
                onHistory={() => setActiveView('history')}
                onAccess={() => setActiveView('access')}
                onOnlineUsers={() => setActiveView('online-users')}
                onChangeCompany={onBackToOrgs}
                onLogout={onLogout}
              />
            </div>
          </div>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6" style={{ maxHeight: '100%' }}>
          <AnimatePresence mode="wait">
            {renderContent()}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

// Wrapper avec SCIProvider
const MecaniqueCarrosserieDashboard: React.FC<MecaniqueCarrosserieDashboardProps> = (props) => {
  return (
    <SCIProvider>
      <MecaniqueCarrosserieDashboardInner {...props} />
    </SCIProvider>
  );
};

export default MecaniqueCarrosserieDashboard;
