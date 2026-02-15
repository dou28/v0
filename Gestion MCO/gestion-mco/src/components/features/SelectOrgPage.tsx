import { motion } from "motion/react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Building2, PlusCircle, Users, Loader2, Car, Wrench, Wallet, Edit3, Trash2, Shield, LogOut, Sun, Moon, Monitor, Calendar, Download, RefreshCw, Smartphone, Apple, Info, Search } from "lucide-react";
import { Button } from "../ui/button";
import { Card3D } from "../Card3D";
import { VortexBackground } from "../VortexBackground";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Badge } from "../ui/badge";
import { toast } from "sonner";
import { OrganizationType } from "../OrganizationTypeSelector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { CompanyAccessManager } from "../CompanyAccessManager";
import { AdminDashboard } from "../AdminDashboard";
import { DiagnosticCenterSimple as DiagnosticCenter } from "../admin/DiagnosticCenter-Simple";
import { supabase } from "@/utils/supabase/client";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { checkForUpdate, downloadUpdate, openReleasePage, isAndroid as isAndroidUpdate } from "../../services/androidUpdateService";
import { useIsAdmin } from "../../hooks/useIsAdmin";
import { Activity } from "lucide-react";

interface Organization {
  id: string;
  name: string;
  role?: string;
  type: OrganizationType;
}

interface SelectOrgPageProps {
  organizations: Organization[];
  onSelect: (org: Organization) => void;
  isLoading?: boolean;
  onCreateOrg?: (name: string, type: OrganizationType) => void;
  onDeleteOrg?: (orgId: string) => void;
  onUpdateOrg?: (orgId: string, newName: string) => void;
  onRestoreOrg?: (org: Organization) => void;
  onLogout?: () => void;
  userEmail?: string;
  userTheme?: 'light' | 'dark' | 'system';
  onThemeChange?: (theme: 'light' | 'dark' | 'system') => void;
  userRole?: 'user' | 'admin' | 'system_admin';
  onRetryLoad?: () => void; // Fonction pour réessayer de charger les organisations
}

const getOrgTypeIcon = (type: OrganizationType) => {
  switch (type) {
    case "fleet":
      return Car;
    case "multi-management":
      return Building2;
    case "mechanic":
    case "Mécanique et Carrosserie":
      return Wrench;
    case "budget":
      return Wallet;
    case "taxi-fleet":
      return Car;
    case "planning":
      return Calendar;
    case "recherche-vehicules-occasion":
      return Search;
    case "entreprise":
      return Building2;
    default:
      return Building2;
  }
};

const getOrgTypeLabel = (type: OrganizationType) => {
  switch (type) {
    case "fleet":
      return "Gestion de Flotte";
    case "multi-management":
      return "Gestion Multi";
    case "mechanic":
    case "Mécanique et Carrosserie":
      return "Mécanique et Carrosserie";
    case "budget":
      return "Gestion Budgétaire";
    case "taxi-fleet":
      return "Flotte de Taxi";
    case "planning":
      return "Planning & Dispatch";
    case "recherche-vehicules-occasion":
      return "Recherche véhicules d'occasion";
    case "entreprise":
      return "Entreprise";
    default:
      return "Entreprise";
  }
};

const getOrgTypeColor = (type: OrganizationType) => {
  switch (type) {
    case "fleet":
      return "from-blue-500 to-blue-600";
    case "multi-management":
      return "from-gray-500 to-gray-600";
    case "mechanic":
    case "Mécanique et Carrosserie":
      return "from-orange-500 to-orange-600";
    case "budget":
      return "from-green-500 to-green-600";
    case "taxi-fleet":
      return "from-red-500 to-red-600";
    case "planning":
      return "from-purple-500 to-indigo-600";
    case "recherche-vehicules-occasion":
      return "from-indigo-500 to-cyan-600";
    case "entreprise":
      return "from-purple-500 to-purple-600";
    default:
      return "from-purple-500 to-purple-600";
  }
};

export function SelectOrgPage({ organizations, onSelect, isLoading, onCreateOrg, onDeleteOrg, onUpdateOrg, onRestoreOrg, onLogout, userEmail, userTheme, onThemeChange, userRole, onRetryLoad }: SelectOrgPageProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showManageAccess, setShowManageAccess] = useState(false);
  const [showEditOrg, setShowEditOrg] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgType, setNewOrgType] = useState<OrganizationType>("entreprise");
  const [editOrgName, setEditOrgName] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDownloaded, setUpdateDownloaded] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<any>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const { isAdmin, isLoading: isLoadingAdmin, userRole: adminUserRole } = useIsAdmin();

  // Récupérer l'ID de l'utilisateur connecté
  useEffect(() => {
    const getUserId = async () => {
      try {
        // SANS Promise.race pour éviter les AbortError
        // Laisser Supabase gérer son timeout naturellement
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          setCurrentUserId(session.user.id);
        }
      } catch (error: any) {
        // Gérer les AbortError spécifiquement - ne pas afficher d'avertissement
        // Supabase peut annuler des requêtes pour diverses raisons (timeout interne, etc.)
        // C'est géré normalement, pas besoin d'afficher un avertissement
        if (error.name !== 'AbortError' && !error.message?.includes('aborted')) {
          // Seulement afficher les erreurs non-AbortError
          console.error('❌ Erreur lors de la récupération de l\'ID utilisateur:', error);
        }
      }
    };
    getUserId();
  }, []);

  // Vérifier les mises à jour Electron (seulement si on est dans Electron)
  useEffect(() => {
    const electron = (window as any).electron;
    if (electron && electron.isElectron) {
      // Vérifier les mises à jour au chargement
      if (electron.checkForUpdates) {
        electron.checkForUpdates();
      }

      // Écouter les événements de mise à jour
      const handleUpdateAvailable = (_event: any, info: any) => {
        setUpdateAvailable(true);
        setUpdateInfo(info);
        toast.info(`Mise à jour disponible : version ${info.version}`);
      };

      const handleUpdateDownloaded = (_event: any, info: any) => {
        setUpdateDownloaded(true);
        setUpdateInfo(info);
        toast.success('Mise à jour téléchargée ! Cliquez pour redémarrer et installer.');
      };

      const handleUpdateError = (_event: any, error: string) => {
        console.error('Erreur mise à jour:', error);
        // Ne pas afficher d'erreur à l'utilisateur si la vérification échoue
      };

      // Nettoyer les listeners
      const cleanupFunctions: (() => void)[] = [];

      if (electron.onUpdateAvailable) {
        const cleanup = electron.onUpdateAvailable(handleUpdateAvailable);
        if (cleanup) cleanupFunctions.push(cleanup);
      }
      if (electron.onUpdateDownloaded) {
        const cleanup = electron.onUpdateDownloaded(handleUpdateDownloaded);
        if (cleanup) cleanupFunctions.push(cleanup);
      }
      if (electron.onUpdateError) {
        const cleanup = electron.onUpdateError(handleUpdateError);
        if (cleanup) cleanupFunctions.push(cleanup);
      }

      // Nettoyer les listeners au démontage
      return () => {
        cleanupFunctions.forEach(cleanup => cleanup());
      };
    }

    // Si on est sur Android, vérifier les mises à jour OTA
    if (isAndroidUpdate()) {
      // Vérifier les mises à jour après un délai (pour ne pas ralentir le chargement)
      const checkAndroidUpdate = async () => {
        try {
          const updateInfo = await checkForUpdate();
          if (updateInfo) {
            setUpdateAvailable(true);
            setUpdateInfo(updateInfo);
            toast.info(`Mise à jour Android disponible : version ${updateInfo.version}`);
          }
        } catch (error) {
          console.error('[Android Update] Erreur lors de la vérification:', error);
        }
      };

      // Vérifier après 3 secondes
      const timeoutId = setTimeout(checkAndroidUpdate, 3000);

      // Vérifier périodiquement (toutes les heures)
      const intervalId = setInterval(checkAndroidUpdate, 60 * 60 * 1000);

      return () => {
        clearTimeout(timeoutId);
        clearInterval(intervalId);
      };
    }
  }, []);

  const handleManageAccess = (e: React.MouseEvent, org: Organization) => {
    e.stopPropagation();
    setSelectedOrg(org);
    setShowManageAccess(true);
  };

  const handleEditOrg = (e: React.MouseEvent, org: Organization) => {
    e.stopPropagation();
    setSelectedOrg(org);
    setEditOrgName(org.name);
    setShowEditOrg(true);
  };

  const handleDeleteOrg = (e: React.MouseEvent, org: Organization) => {
    e.stopPropagation();
    setSelectedOrg(org);
    setShowDeleteConfirm(true);
  };

  const handleSaveEdit = () => {
    if (editOrgName.trim() && selectedOrg && onUpdateOrg) {
      onUpdateOrg(selectedOrg.id, editOrgName);
      toast.success(`Entreprise renommée en "${editOrgName}"`);
      setShowEditOrg(false);
      setEditOrgName("");
    }
  };

  const handleConfirmDelete = () => {
    if (selectedOrg && onDeleteOrg) {
      onDeleteOrg(selectedOrg.id);
      toast.success(`Entreprise "${selectedOrg.name}" supprimée`);
      setShowDeleteConfirm(false);
    }
  };

  const handleCreateOrg = () => {
    if (newOrgName.trim() && onCreateOrg) {
      console.log('🔵 ========== DÉBUT CRÉATION ORGANISATION ==========');
      console.log('🔵 Création organisation avec:', { name: newOrgName, type: newOrgType });
      console.log('🔵 Type sélectionné (valeur brute):', newOrgType);
      console.log('🔵 Type sélectionné (typeof):', typeof newOrgType);
      console.log('🔵 Type sélectionné (JSON.stringify):', JSON.stringify(newOrgType));
      console.log('🔵 Type sélectionné (length):', newOrgType?.length);
      console.log('🔵 Type sélectionné (trim):', newOrgType?.trim());
      console.log('🔵 Type sélectionné (=== "planning"):', newOrgType === 'planning');
      console.log('🔵 Type sélectionné (=== "entreprise"):', newOrgType === 'entreprise');
      
      // S'assurer que le type est bien passé (ne pas utiliser || car "planning" est truthy)
      // Seulement utiliser 'entreprise' si newOrgType est vraiment vide/null/undefined
      const typeToSend = (newOrgType && newOrgType.trim() !== '') ? newOrgType.trim() : 'entreprise';
      console.log('🔵 Type qui sera envoyé à onCreateOrg:', typeToSend);
      console.log('🔵 Type qui sera envoyé (=== "planning"):', typeToSend === 'planning');
      console.log('🔵 ========== FIN LOGS CRÉATION ==========');
      
      // onCreateOrg attend (name, type) pas un objet
      onCreateOrg(newOrgName, typeToSend as OrganizationType);
      
      toast.success(`Entreprise "${newOrgName}" créée avec succès`);
      setNewOrgName("");
      setNewOrgType("entreprise");
      setShowCreate(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="h-12 w-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  // Détecter si on est sur Android/Capacitor pour éviter position: fixed qui bloque le scroll
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div 
      className={`flex flex-col items-center ${isAndroid ? 'justify-start' : 'justify-center'} relative overflow-x-hidden min-h-screen w-full`}
      style={{ 
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        margin: 0,
        padding: '80px 16px 16px 16px',
        overflowX: 'hidden'
      }}
    >
      {/* Indicateur de mise à jour - En haut à gauche */}
      {(updateAvailable || updateDownloaded) && (
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute top-4 left-4 z-30"
        >
          <Button
            onClick={() => {
              const electron = (window as any).electron;
              if (electron && electron.isElectron && updateDownloaded) {
                // Windows/Electron : Redémarrer et installer
                setIsUpdating(true);
                electron.quitAndInstall();
              } else if (electron && electron.isElectron && updateAvailable) {
                // Windows/Electron : Forcer la vérification
                electron.checkForUpdates();
              } else if (isAndroidUpdate() && updateAvailable && updateInfo) {
                // Android : Ouvrir le lien de téléchargement de l'APK
                setIsUpdating(true);
                downloadUpdate(updateInfo.downloadUrl || updateInfo.releaseUrl);
                toast.success('Téléchargement de la mise à jour démarré. Installez l\'APK une fois téléchargé.');
              }
            }}
            className={`shadow-3d-strong backdrop-blur-xl border-2 ${
              updateDownloaded 
                ? 'bg-green-500/90 hover:bg-green-600/90 border-green-400 text-white' 
                : 'bg-cyan-500/90 hover:bg-cyan-600/90 border-cyan-400 text-white'
            }`}
            disabled={isUpdating}
          >
            {isUpdating ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Installation...
              </>
            ) : updateDownloaded ? (
              <>
                <Download className="mr-2 h-4 w-4" />
                {isAndroidUpdate() ? 'Télécharger' : 'Redémarrer et installer'}
                {updateInfo?.version && ` (v${updateInfo.version})`}
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Mise à jour disponible
                {updateInfo?.version && ` (v${updateInfo.version})`}
              </>
            )}
          </Button>
        </motion.div>
      )}

      {/* Menu de téléchargement et diagnostic - En haut à gauche (toujours visible) */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`absolute ${(updateAvailable || updateDownloaded) ? 'top-20' : 'top-4'} left-4 z-30 flex items-center gap-2`}
      >
        {/* Bouton "Télécharger" avec menu déroulant (tous les écrans) */}
        <DropdownMenu open={showDownloadMenu} onOpenChange={setShowDownloadMenu}>
          <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="shadow-3d-strong backdrop-blur-xl bg-white/10 dark:bg-white/10 border-white/20 dark:border-white/20 hover:bg-white/20 dark:hover:bg-white/20 text-slate-800 dark:text-white min-h-[44px]"
            >
              <Download className="mr-2 h-4 w-4" />
              <span className="text-xs">Télécharger</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="shadow-3d-strong backdrop-blur-xl bg-background/95 border-white/20">
            <DropdownMenuLabel>Télécharger l'application</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                window.open('https://github.com/dou28/Gestion-Marchand-CO-Final/releases/latest', '_blank');
                setShowDownloadMenu(false);
              }}
              className="cursor-pointer"
            >
              <Monitor className="mr-2 h-4 w-4" />
              <div className="flex flex-col">
                <span>Windows (.exe)</span>
                <span className="text-xs opacity-75">Téléchargez le .exe (ignorez .blockmap)</span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                window.open('https://github.com/dou28/Gestion-Marchand-CO-Final/releases/latest', '_blank');
                setShowDownloadMenu(false);
              }}
              className="cursor-pointer"
            >
              <Smartphone className="mr-2 h-4 w-4" />
              Android (.apk)
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                toast.info(
                  <div className="space-y-2">
                    <p className="font-semibold">Ajouter à l'écran d'accueil sur iOS</p>
                    <ol className="text-sm space-y-1 list-decimal list-inside">
                      <li>Ouvrez Safari (pas Chrome)</li>
                      <li>Appuyez sur le bouton Partager</li>
                      <li>Sélectionnez "Sur l'écran d'accueil"</li>
                    </ol>
                  </div>,
                  { duration: 10000 }
                );
                setShowDownloadMenu(false);
              }}
              className="cursor-pointer"
            >
              <Apple className="mr-2 h-4 w-4" />
              iOS (Installer)
              <Info className="ml-auto h-4 w-4 opacity-50" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Bouton Diagnostic - Visible pour les admins */}
        {/* Afficher si : userRole est admin OU adminUserRole est admin OU isAdmin est true */}
        {(userRole === 'admin' || adminUserRole === 'admin' || isAdmin) && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  console.log('🔍 Clic sur bouton Diagnostic:', { isAdmin, isLoadingAdmin, adminUserRole, userRole });
                  setShowDiagnostic(true);
                }}
                className="shadow-3d-strong backdrop-blur-xl bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border-purple-400/50 hover:bg-gradient-to-r hover:from-purple-500/30 hover:to-cyan-500/30 text-slate-800 dark:text-white min-h-[44px]"
                aria-label="Ouvrir le centre de diagnostic"
              >
                <Activity className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Centre de Diagnostic (Admin)</p>
            </TooltipContent>
          </Tooltip>
        )}

      </motion.div>
      
      {/* Barre supérieure avec déconnexion et thème */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-4 right-4 flex items-center gap-2 md:gap-3 z-20 flex-wrap"
      >
        {/* Sélecteur de thème */}
        {onThemeChange && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shadow-3d-strong backdrop-blur-xl bg-white/10 dark:bg-white/10 border-cyan-400/30 hover:bg-cyan-500/20 hover:border-cyan-400/50 text-slate-800 dark:text-cyan-200 min-h-[44px] min-w-[44px]"
                aria-label="Changer le thème"
              >
                {userTheme === 'light' && <Sun className="h-5 w-5" />}
                {userTheme === 'dark' && <Moon className="h-5 w-5" />}
                {userTheme === 'system' && <Monitor className="h-5 w-5" />}
                {!userTheme && <Monitor className="h-5 w-5" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="shadow-3d-strong">
              <DropdownMenuLabel>Thème</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onThemeChange('light')}>
                <Sun className="mr-2 h-4 w-4" />
                Clair
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onThemeChange('dark')}>
                <Moon className="mr-2 h-4 w-4" />
                Sombre
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onThemeChange('system')}>
                <Monitor className="mr-2 h-4 w-4" />
                Système
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Bouton de déconnexion */}
        {onLogout && (
          <Button
            variant="outline"
            onClick={onLogout}
            className="shadow-3d-strong backdrop-blur-xl bg-white/10 dark:bg-white/10 border-cyan-400/30 hover:bg-cyan-500/20 hover:border-cyan-400/50 text-slate-800 dark:text-cyan-200 min-h-[44px] text-xs md:text-sm"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Déconnexion
          </Button>
        )}
      </motion.div>
      
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl space-y-4 md:space-y-8 relative z-10 flex flex-col md:block"
      >
        <motion.div
          className="text-center space-y-3"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-center gap-4">
            <h1 className="text-4xl tracking-tight text-white font-bold drop-shadow-[0_2px_20px_rgba(6,182,212,0.5)]">Bienvenue</h1>
            {organizations.some((org) => org.role === "admin") && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 }}
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="shadow-3d-strong backdrop-blur-xl bg-white/10 border-cyan-400/30 hover:bg-cyan-500/20 hover:border-cyan-400/50 text-cyan-200 relative z-50"
                  style={{ pointerEvents: 'auto' }}
                  onClick={(e) => {
                    console.log('🛡️ Bouton "Panneau d\'administration" cliqué');
                    e.stopPropagation();
                    const adminOrg = organizations.find((org) => org.role === "admin");
                    if (adminOrg) {
                      setSelectedOrg(adminOrg);
                      setShowAdminPanel(true);
                    } else {
                      console.warn('⚠️ Aucune organisation admin trouvée');
                    }
                  }}
                >
                  <Shield className="mr-2 h-5 w-5" />
                  Panneau d'administration
                </Button>
              </motion.div>
            )}
            {/* Bouton Administration Système - Visible si userRole (props) OU adminUserRole (useIsAdmin) est admin */}
            {(userRole === 'admin' || adminUserRole === 'admin' || isAdmin) && (
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Button
                  size="lg"
                  className="shadow-3d-strong glow-effect-strong bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                  onClick={() => {
                    const systemOrg = organizations[0] || {
                      id: 'system',
                      name: 'Administration Système',
                      role: 'admin' as const,
                      type: 'entreprise' as OrganizationType
                    };
                    setSelectedOrg(systemOrg);
                    setShowAdminPanel(true);
                  }}
                >
                  <Shield className="mr-2 h-5 w-5" />
                  🔧 Administration Système
                </Button>
              </motion.div>
            )}
          </div>
          <p className="text-cyan-200/70 text-lg drop-shadow-lg">
            Veuillez sélectionner une entreprise pour accéder à votre espace
          </p>
        </motion.div>

        {/* Conteneur liste des organisations */}
        <div 
          className="w-full flex flex-col md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 px-2 md:px-0"
        >
          {/* Indicateur de connexion lente */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="col-span-full mb-4"
            >
              <Card className="shadow-3d-strong backdrop-blur-xl bg-yellow-500/10 border-yellow-400/30">
                <CardContent className="p-6 text-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="inline-block mb-3"
                  >
                    <Loader2 className="h-8 w-8 mx-auto text-yellow-400" />
                  </motion.div>
                  <h3 className="text-lg font-semibold mb-2 text-yellow-300">Connexion lente détectée</h3>
                  <p className="text-yellow-200/70 text-sm mb-4">
                    Le chargement prend plus de temps que prévu. Veuillez patienter...
                  </p>
                  <div className="flex items-center justify-center gap-2 text-xs text-yellow-200/50">
                    <Info className="h-4 w-4" />
                    <span>Les requêtes peuvent prendre jusqu'à 30 secondes sur une connexion lente</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Message si aucune organisation */}
          {!isLoading && organizations.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="col-span-full"
            >
              <Card className="shadow-3d-strong backdrop-blur-xl bg-white/10 border-white/10">
                <CardContent className="p-8 text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                  >
                    <Building2 className="h-16 w-16 mx-auto mb-4 text-cyan-400/70" />
                  </motion.div>
                  <h3 className="text-xl font-semibold mb-2 text-white">Aucune organisation trouvée</h3>
                  <p className="text-cyan-200/60 mb-6">
                    Vous n'avez pas encore d'organisation. Créez-en une pour commencer !
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    {onRetryLoad && (
                      <Button
                        onClick={(e) => {
                          console.log('🔵 Bouton "Réessayer" cliqué');
                          e.stopPropagation();
                          if (onRetryLoad) {
                            onRetryLoad();
                          } else {
                            console.warn('⚠️ onRetryLoad n\'est pas défini');
                          }
                        }}
                        size="lg"
                        variant="outline"
                        className="shadow-3d-strong border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/20 relative z-50"
                        style={{ pointerEvents: 'auto' }}
                      >
                        <RefreshCw className="mr-2 h-5 w-5" />
                        Réessayer
                      </Button>
                    )}
                    <Button
                      onClick={(e) => {
                        console.log('🟢 Bouton "Créer votre première organisation" cliqué');
                        e.stopPropagation();
                        setShowCreate(true);
                      }}
                      size="lg"
                      className="shadow-3d-strong bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white relative z-50"
                      style={{ pointerEvents: 'auto' }}
                    >
                      <PlusCircle className="mr-2 h-5 w-5" />
                      Créer votre première organisation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Liste des organisations */}
          {organizations.map((org, index) => (
            <motion.div
              key={org.id}
              initial={{ opacity: 0, y: 20, rotateX: -20 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ delay: index * 0.1 }}
              className="w-full md:w-auto"
            >
              <Card3D>
                <Card
                  className="cursor-pointer backdrop-blur-xl bg-white/80 dark:bg-transparent border-purple-300 dark:border-cyan-400/20 hover:border-purple-500 dark:hover:border-cyan-400/50 transition-all shadow-3d-strong hover:glow-effect-strong group overflow-hidden min-h-[44px] md:min-h-0 relative"
                  onClick={(e) => {
                    // Ne pas sélectionner si on clique sur un bouton d'édition/suppression
                    if ((e.target as HTMLElement).closest('button')) {
                      return;
                    }
                    console.log('🟡 Organisation sélectionnée:', org.name);
                    onSelect(org);
                  }}
                  style={{
                    boxShadow: '0 0 30px rgba(6, 182, 212, 0.3), 0 0 60px rgba(6, 182, 212, 0.1)',
                    zIndex: 1
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 via-transparent to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
                    <CardTitle className="text-lg truncate pr-4 text-slate-800 dark:text-white">
                      {org.name}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {(org.role === "admin" || org.role === "creator") && (
                        <>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              console.log('✏️ Bouton "Éditer" cliqué pour:', org.name);
                              e.stopPropagation();
                              handleEditOrg(e, org);
                            }}
                            className="p-1.5 rounded-md hover:bg-cyan-500/20 transition-colors relative z-50"
                            style={{ pointerEvents: 'auto' }}
                            aria-label={`Modifier ${org.name}`}
                          >
                            <Edit3 className="h-4 w-4 text-cyan-300/70 hover:text-cyan-300 transition-colors" />
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              console.log('🗑️ Bouton "Supprimer" cliqué pour:', org.name);
                              e.stopPropagation();
                              handleDeleteOrg(e, org);
                            }}
                            className="p-1.5 rounded-md hover:bg-red-500/20 transition-colors relative z-50"
                            style={{ pointerEvents: 'auto' }}
                            aria-label={`Supprimer ${org.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-red-300/70 hover:text-red-400 transition-colors" />
                          </motion.button>
                        </>
                      )}
                      <motion.div
                        whileHover={{ rotate: 360, scale: 1.2 }}
                        transition={{ duration: 0.6 }}
                        className={`p-2 rounded-lg bg-gradient-to-br ${getOrgTypeColor(org.type)} shadow-sm`}
                      >
                        {(() => {
                          const Icon = getOrgTypeIcon(org.type);
                          return <Icon className="h-5 w-5 text-white" />;
                        })()}
                      </motion.div>
                    </div>
                  </CardHeader>

                  <CardContent className="relative z-10">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-xs font-normal border-purple-400 dark:border-cyan-400/30 text-purple-700 dark:text-cyan-200/80">
                          {getOrgTypeLabel(org.type)}
                        </Badge>
                        <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-purple-100 dark:bg-cyan-500/20 backdrop-blur-sm border border-purple-400 dark:border-cyan-400/20">
                          <span className="text-xs text-purple-800 dark:text-cyan-100">
                            <span className="font-medium">
                              {org.role === "admin" ? "Admin" : org.role === "creator" ? "Créateur" : "Membre"}
                            </span>
                          </span>
                        </div>
                      </div>

                      {(org.role === "admin" || org.role === "creator") && (
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full shadow-3d-strong bg-purple-100 dark:bg-cyan-500/10 border-purple-400 dark:border-cyan-400/30 text-purple-800 dark:text-cyan-100 hover:bg-purple-200 dark:hover:bg-cyan-500/20 hover:border-purple-500 dark:hover:border-cyan-400/50 min-h-[44px]"
                            onClick={(e) => handleManageAccess(e, org)}
                          >
                            <Users className="mr-2 h-4 w-4" />
                            Gérer les accès
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Card3D>
            </motion.div>
          ))}

          <motion.div
            initial={{ opacity: 0, y: 20, rotateX: -20 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: organizations.length * 0.1 }}
            className="w-full md:w-auto"
          >
            <Card3D>
              <Card
                className="cursor-pointer border-dashed border-2 backdrop-blur-xl bg-white/5 border-cyan-400/30 hover:border-cyan-400/60 hover:bg-cyan-500/10 transition-all flex flex-col items-center justify-center min-h-[44px] md:min-h-[200px] shadow-3d-strong hover:glow-effect-strong group py-4 md:py-0 relative z-50"
                onClick={(e) => {
                  console.log('➕ Bouton "Créer une entreprise" cliqué');
                  e.stopPropagation();
                  setShowCreate(true);
                }}
                style={{
                  boxShadow: '0 0 20px rgba(6, 182, 212, 0.2)',
                  pointerEvents: 'auto'
                }}
              >
                <motion.div
                  className="flex flex-col items-center gap-4 text-cyan-300/70 group-hover:text-cyan-300 transition-colors"
                  whileHover={{ scale: 1.1 }}
                >
                  <motion.div
                    whileHover={{ rotate: 90 }}
                    transition={{ duration: 0.3 }}
                  >
                    <PlusCircle className="h-12 w-12" />
                  </motion.div>
                  <span className="font-medium">Créer une entreprise</span>
                </motion.div>
              </Card>
            </Card3D>
          </motion.div>
        </div>
      </motion.div>

      {/* Dialog Create Organization */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Créer une nouvelle entreprise</DialogTitle>
            <DialogDescription>
              Entrez le nom de votre entreprise pour commencer
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="orgName">Nom de l'entreprise</Label>
              <Input
                id="orgName"
                placeholder="Ex: Transport Express"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                className="shadow-3d-strong"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type" className="text-white font-medium">Type d'entreprise *</Label>
              <select
                id="type"
                value={newOrgType}
                onChange={(e) => {
                  const selectedValue = e.target.value;
                  console.log('🔵 onChange select - valeur sélectionnée:', selectedValue);
                  console.log('🔵 onChange select - type de la valeur:', typeof selectedValue);
                  setNewOrgType(selectedValue as OrganizationType);
                  console.log('🔵 onChange select - newOrgType après setState:', selectedValue);
                }}
                className="w-full h-14 px-4 rounded-xl bg-gradient-to-br from-purple-900/80 via-slate-800 to-blue-900/80 border-2 border-purple-400/60 text-white text-base font-medium shadow-2xl focus:outline-none focus:ring-4 focus:ring-purple-500/50 focus:border-purple-400 hover:border-purple-300 hover:shadow-purple-500/30 transition-all duration-300 cursor-pointer backdrop-blur-sm"
                style={{
                  backgroundImage: 'linear-gradient(135deg, rgba(88, 28, 135, 0.8) 0%, rgba(30, 41, 59, 0.9) 50%, rgba(29, 78, 216, 0.8) 100%)',
                }}
              >
                <option value="entreprise" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>🏢 Entreprise</option>
                <option value="fleet" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>🚗 Gestion de Flotte</option>
                <option value="Mécanique et Carrosserie" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>🔧 Mécanique et Carrosserie</option>
                <option value="budget" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>💰 Gestion Budgétaire</option>
                <option value="taxi-fleet" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>🚕 Flotte de Taxi</option>
                <option value="planning" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>📅 Planning & Dispatch</option>
                <option value="recherche-vehicules-occasion" style={{ backgroundColor: '#1e293b', color: '#ffffff', padding: '10px' }}>🔍 Recherche véhicules d'occasion</option>
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>
              Annuler
            </Button>
            <Button 
              onClick={(e) => {
                console.log('✅ Bouton "Créer" dans le dialog cliqué');
                console.log('📋 Données:', { name: newOrgName, type: newOrgType });
                e.stopPropagation();
                handleCreateOrg();
              }} 
              disabled={!newOrgName.trim()}
              className="relative z-50"
              style={{ pointerEvents: 'auto' }}
            >
              Créer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Admin Panel */}
      <Dialog open={showAdminPanel} onOpenChange={setShowAdminPanel}>
        <DialogContent
          className="shadow-3d-strong !max-w-[96vw] w-[96vw] !max-h-[96vh] h-[96vh] p-0"
          style={{ overflow: 'hidden' }}
          onPointerDownOutside={(e) => {
            const t = e.target as HTMLElement;
            if (t?.closest?.('[data-slot="select-content"]')) e.preventDefault();
          }}
          onInteractOutside={(e) => {
            const t = e.target as HTMLElement;
            if (t?.closest?.('[data-slot="select-content"]')) e.preventDefault();
          }}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Panneau d&apos;Administration</DialogTitle>
            <DialogDescription>
              Gestion complète du système pour {selectedOrg?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="h-full overflow-y-auto pt-10 pr-12">
            {selectedOrg && (
              <AdminDashboard
                companyName={selectedOrg.name}
                companyId={selectedOrg.id}
                onClose={() => setShowAdminPanel(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Manage Access */}
      <Dialog open={showManageAccess} onOpenChange={setShowManageAccess}>
        <DialogContent 
          className={`shadow-3d-strong !max-w-[90vw] w-[90vw] !max-h-[90vh] overflow-y-auto`}
        >
          <DialogHeader>
            <DialogTitle>Accès - {selectedOrg?.name}</DialogTitle>
            <DialogDescription>
              Gérez les utilisateurs et leurs accès pour cette entreprise
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedOrg && currentUserId && (
              <CompanyAccessManager
                organizationId={selectedOrg.id}
                organizationName={selectedOrg.name}
                currentUserId={currentUserId}
                currentUserRole={(selectedOrg.role as "admin" | "member" | "creator") || 'member'}
                onClose={() => setShowManageAccess(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Edit Organization */}
      <Dialog open={showEditOrg} onOpenChange={setShowEditOrg}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Modifier l'entreprise</DialogTitle>
            <DialogDescription>
              Modifiez le nom de votre entreprise
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="orgName">Nom de l'entreprise</Label>
              <Input
                id="orgName"
                placeholder="Ex: Transport Express"
                value={editOrgName}
                onChange={(e) => setEditOrgName(e.target.value)}
                className="shadow-3d-strong"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditOrg(false)}>
              Annuler
            </Button>
            <Button onClick={handleSaveEdit} disabled={!editOrgName.trim()}>
              Sauvegarder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Delete Organization */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="shadow-3d-strong">
          <DialogHeader>
            <DialogTitle>Supprimer l'entreprise</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer cette entreprise ?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Annuler
            </Button>
            <Button onClick={handleConfirmDelete} className="bg-red-500 hover:bg-red-600">
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Diagnostic Center - Toujours visible si showDiagnostic est true */}
      {showDiagnostic && (
        <DiagnosticCenter onClose={() => setShowDiagnostic(false)} />
      )}

    </div>
  );
}
