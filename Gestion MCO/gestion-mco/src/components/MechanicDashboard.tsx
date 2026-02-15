import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "../utils/supabase/client";
import {
  LayoutDashboard,
  Car,
  Wrench,
  Paintbrush,
  Users,
  UserCog,
  TrendingUp,
  Calendar,
  Settings as SettingsIcon,
  FileText,
  StickyNote,
  Menu,
  X,
  LogOut,
  Building2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Card3D } from "./Card3D";
import { ThemeToggle } from "./ThemeToggle";
import { VehiclesManager } from "./VehiclesManager";
import { MechanicManager } from "./MechanicManager";
import { BodyworkManager } from "./BodyworkManager";
import { ClientsManager } from "./ClientsManager";
import { ClientProvider } from "./ClientContext";
// Statistiques et Planning ont été supprimés comme demandé
import { MaintenanceManager } from "./MaintenanceManager";
import { TechniciensManager } from "./TechniciensManager";
import { DocumentsManager } from "./DocumentsManager";
import { NotesManager } from "./NotesManager";
import { UserMenu } from "./UserMenu";

type MechanicView =
  | "dashboard"
  | "vehicles"
  | "mechanic"
  | "bodywork"
  | "clients"
  | "maintenance"
  | "techniciens"
  | "documents"
  | "notes";

interface MechanicDashboardProps {
  organizationName: string;
  organizationId: string;
  userEmail: string;
  onLogout: () => void;
  onBackToOrgs: () => void;
  userTheme?: string;
  onThemeChange?: (theme: string) => void;
  userRole?: string;
}

export function MechanicDashboard({
  organizationName,
  organizationId,
  userEmail,
  onLogout,
  onBackToOrgs,
  userTheme,
  onThemeChange,
  userRole,
}: MechanicDashboardProps) {
  const [currentView, setCurrentView] = useState<MechanicView>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [userName, setUserName] = useState<string>("Utilisateur");
  const [actualUserRole, setActualUserRole] = useState<"admin" | "manager" | "user">("user");
  
  // 🔥 Charger les vraies données utilisateur depuis Supabase
  useEffect(() => {
    const loadUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('name, role')
        .eq('id', user.id)
        .single();
      
      if (profile) {
        setUserName(profile.name || "Utilisateur");
        setActualUserRole(profile.role || "user");
      }
    };
    
    loadUserData();
  }, []);

  const menuItems = [
    { id: "dashboard" as MechanicView, label: "📊 Tableau de bord", icon: LayoutDashboard },
    { id: "vehicles" as MechanicView, label: "🚗 Véhicules", icon: Car },
    { id: "mechanic" as MechanicView, label: "🔧 Mécanique", icon: Wrench },
    { id: "bodywork" as MechanicView, label: "🎨 Carrosserie", icon: Paintbrush },
    { id: "clients" as MechanicView, label: "👥 Clients", icon: Users },
    { id: "maintenance" as MechanicView, label: "⚙️ Maintenance", icon: SettingsIcon },
    { id: "techniciens" as MechanicView, label: "👨‍🔧 Techniciens", icon: UserCog },
    { id: "documents" as MechanicView, label: "📄 Documents", icon: FileText },
    { id: "notes" as MechanicView, label: "📝 Notes", icon: StickyNote },
  ];

  // 🔥 États pour les vraies statistiques
  const [stats, setStats] = useState([
    { label: "Interventions en cours", value: "0", change: "0", color: "from-blue-500 to-blue-600", icon: Wrench },
    { label: "Véhicules", value: "0", change: "0", color: "from-orange-500 to-orange-600", icon: Car },
    { label: "Clients", value: "0", change: "0", color: "from-green-500 to-green-600", icon: Users },
    { label: "Employés", value: "0", change: "0", color: "from-purple-500 to-purple-600", icon: TrendingUp },
  ]);
  
  // 🔥 Charger les vraies statistiques depuis Supabase
  useEffect(() => {
    const loadStats = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        
        // Récupérer l'organization_id depuis organization_members
        const { data: membership } = await supabase
          .from('organization_members')
          .select('organization_id')
          .eq('user_id', user.id)
          .limit(1)
          .single();
          
        if (!membership) return;
        const orgId = membership.organization_id;
        
        // Compter les interventions en cours (seulement si la table existe)
        let interventionsCount = 0;
        try {
          const result = await supabase
            .from('interventions')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', orgId)
            .in('statut', ['en_attente', 'en_cours']);
          interventionsCount = result.count || 0;
        } catch (e) {
          // Table interventions n'existe pas encore, c'est OK
          console.log('ℹ️ Table interventions pas encore créée');
        }
        
        // Compter les véhicules
        const { count: vehiclesCount } = await supabase
          .from('vehicles')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', orgId);
        
        // Compter les clients
        const { count: clientsCount } = await supabase
          .from('clients')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', orgId);
        
        // Compter les employés (drivers)
        const { count: employeesCount } = await supabase
          .from('drivers')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', orgId);
        
        setStats([
          { label: "Interventions", value: String(interventionsCount), change: "En cours", color: "from-blue-500 to-blue-600", icon: Wrench },
          { label: "Véhicules", value: String(vehiclesCount || 0), change: "Total", color: "from-orange-500 to-orange-600", icon: Car },
          { label: "Clients", value: String(clientsCount || 0), change: "Total", color: "from-green-500 to-green-600", icon: Users },
          { label: "Employés", value: String(employeesCount || 0), change: "Total", color: "from-purple-500 to-purple-600", icon: TrendingUp },
        ]);
      } catch (error) {
        console.error('❌ Erreur chargement stats:', error);
        // Garder les valeurs par défaut (0)
      }
    };
    
    loadStats();
  }, []);

  return (
    <ClientProvider organizationId={organizationId}>
      <div 
        className={`flex overflow-x-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 ${typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? '' : 'overflow-hidden'}`}
        style={{
          position: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? 'relative' : 'fixed',
          top: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? 'auto' : 0,
          left: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? 'auto' : 0,
          width: '100%',
          height: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? 'auto' : '100vh',
          minHeight: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? '100vh' : '100vh',
          margin: 0,
          padding: 0,
          overflowX: 'hidden',
          overflowY: typeof window !== 'undefined' && ((window as any).Capacitor?.getPlatform() === 'android' || /android/i.test(navigator.userAgent)) ? 'visible' : 'hidden',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y'
        }}
      >
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: isSidebarOpen ? 280 : 80,
        }}
        className="border-r border-blue-200/50 bg-gradient-to-b from-white to-blue-50/30 dark:from-slate-900 dark:to-slate-800 flex flex-col shadow-2xl backdrop-blur-sm"
      >
        {/* Header */}
        <div className="p-4 border-b border-blue-200/50 bg-gradient-to-r from-blue-500 to-purple-600">
          <div className="flex items-center justify-between">
            {isSidebarOpen && (
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                  <Building2 className="h-5 w-5 text-white" />
                </div>
                <span className="font-bold truncate text-white drop-shadow-lg">{organizationName}</span>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hover:bg-white/20 text-white"
            >
              {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3">
          <div className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;

              return (
                <motion.div
                  key={item.id}
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    className={`w-full justify-start gap-3 h-11 transition-all duration-200 ${
                      !isSidebarOpen && "justify-center"
                    } ${
                      isActive
                        ? "bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg hover:from-blue-600 hover:to-purple-700"
                        : "hover:bg-blue-100/50 hover:text-blue-700 dark:hover:bg-blue-900/30"
                    }`}
                    onClick={() => setCurrentView(item.id)}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {isSidebarOpen && <span className="font-medium">{item.label}</span>}
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="border-t border-blue-200/50 p-3 bg-gradient-to-r from-red-50 to-pink-50 dark:from-slate-900 dark:to-slate-800">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              variant="ghost"
              className={`w-full justify-start gap-3 text-red-600 hover:text-red-700 hover:bg-red-100/50 dark:hover:bg-red-900/30 h-11 transition-all ${
                !isSidebarOpen && "justify-center"
              }`}
              onClick={onBackToOrgs}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {isSidebarOpen && <span className="font-medium">Changer d'organisation</span>}
            </Button>
          </motion.div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="border-b border-blue-200/50 bg-white/80 dark:bg-white/10 backdrop-blur-lg p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {menuItems.find((item) => item.id === currentView)?.label || "📊 Tableau de bord"}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">{organizationName}</p>
            </motion.div>
            <div className="flex items-center gap-4">
              <ThemeToggle theme={userTheme} onThemeChange={onThemeChange} />
              <UserMenu
                userName={userName}
                userEmail={userEmail}
                userRole={actualUserRole}
                notificationCount={0}
                onMyAccount={() => setCurrentView("dashboard")}
                onEditMode={() => {}}
                onUserManagement={() => {}}
                onSettings={() => {}}
                onHistory={() => {}}
                onAccess={() => {}}
                onChangeCompany={onBackToOrgs}
                onLogout={onLogout}
              />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8 bg-gradient-to-br from-white/50 via-blue-50/30 to-purple-50/30 dark:from-slate-900/50 dark:via-slate-800/30 dark:to-slate-900/50">
          <AnimatePresence mode="wait">
            {currentView === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {stats.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                      <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ scale: 1.05, y: -5 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Card className={`p-6 shadow-2xl border-2 border-white/50 bg-gradient-to-br ${stat.color} text-white overflow-hidden relative group hover:shadow-3xl transition-all duration-300`}>
                          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="relative z-10">
                            <div className="flex items-start justify-between mb-4">
                              <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm group-hover:scale-110 transition-transform">
                                <Icon className="h-6 w-6 text-white" />
                              </div>
                            </div>
                            <p className="text-sm text-white/80 font-medium mb-2">{stat.label}</p>
                            <p className="text-4xl font-bold mb-2 drop-shadow-lg">{stat.value}</p>
                            <div className="flex items-center gap-2">
                              <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm">
                                {stat.change}
                              </Badge>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <Card className="p-8 shadow-2xl border-2 border-blue-200/50 bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600">
                        <Wrench className="h-8 w-8 text-white" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                          Bienvenue dans votre atelier !
                        </h3>
                        <p className="text-muted-foreground">
                          Gérez efficacement votre activité mécanique et carrosserie
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                      <div className="p-4 rounded-lg bg-blue-100/50 dark:bg-blue-900/20">
                        <p className="text-sm text-muted-foreground mb-1">🚗 Véhicules</p>
                        <p className="text-lg font-semibold">Gérez votre parc</p>
                      </div>
                      <div className="p-4 rounded-lg bg-purple-100/50 dark:bg-purple-900/20">
                        <p className="text-sm text-muted-foreground mb-1">👥 Clients</p>
                        <p className="text-lg font-semibold">Suivez vos clients</p>
                      </div>
                      <div className="p-4 rounded-lg bg-green-100/50 dark:bg-green-900/20">
                        <p className="text-sm text-muted-foreground mb-1">🔧 Interventions</p>
                        <p className="text-lg font-semibold">Planifiez les travaux</p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              </motion.div>
            )}

            {currentView === "vehicles" && (
              <motion.div
                key="vehicles"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <VehiclesManager userRole={userRole} />
              </motion.div>
            )}

            {currentView === "mechanic" && (
              <motion.div
                key="mechanic"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <MechanicManager />
              </motion.div>
            )}

            {currentView === "bodywork" && (
              <motion.div
                key="bodywork"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <BodyworkManager />
              </motion.div>
            )}

            {currentView === "clients" && (
              <motion.div
                key="clients"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <ClientsManager />
              </motion.div>
            )}

            {/* Statistiques et Planning ont été supprimés comme demandé */}

            {currentView === "maintenance" && (
              <motion.div
                key="maintenance"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <MaintenanceManager />
              </motion.div>
            )}

            {currentView === "techniciens" && (
              <motion.div
                key="techniciens"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <TechniciensManager />
              </motion.div>
            )}

            {currentView === "documents" && (
              <motion.div
                key="documents"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <DocumentsManager />
              </motion.div>
            )}

            {currentView === "notes" && (
              <motion.div
                key="notes"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <NotesManager />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
    </ClientProvider>
  );
}
