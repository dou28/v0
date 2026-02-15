import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import * as dataService from "@/services/dataService";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  Users,
  UserCheck,
  Building2,
  Activity,
  AlertCircle,
  Clock,
  TrendingUp,
  Settings,
  UserCog,
  Lock,
  History,
  Database,
  BarChart3,
  Eye,
  X,
  Plus,
  FolderOpen,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { projectId, publicAnonKey } from "@/utils/supabase/info";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Badge } from "./ui/badge";
import { Card3D } from "./ui/card-3d";
import { AnimatedBackground } from "./ui/animated-background";
import { OrganizationManagement } from "./OrganizationManagement";
import { UserManagement } from "./UserManagement";
import HistoryPanel from "./HistoryPanel";
import { AccessControlPanel } from "./AccessControlPanel";
import { SystemMonitoring } from "./SystemMonitoring";
import { AuditLogs } from "./admin/AuditLogs";
import { toast } from "sonner";
import { formatDateTimeFr } from "@/utils/formatters";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import type { OrganizationType } from "./OrganizationTypeSelector";

interface AdminDashboardProps {
  companyName: string;
  companyId: string;
  onClose?: () => void;
}

export function AdminDashboard({ companyName, companyId, onClose }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [showAlertsDialog, setShowAlertsDialog] = useState(false);
  const [showCreateOrgDialog, setShowCreateOrgDialog] = useState(false);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(3);
  
  // 🔐 Récupérer l'utilisateur actuel et son rôle
  const [currentUser, setCurrentUser] = useState<{ id: string; role: string } | null>(null);
  
  useEffect(() => {
    const loadCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const profileResult = await dataService.getUserProfile(user.id);
        
        // Utilisateur actuel chargé
        if (profileResult.data) {
          setCurrentUser(profileResult.data);
        }
      }
    };
    loadCurrentUser();
  }, []);
  
  // États pour les données dynamiques
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [activeUsersCount, setActiveUsersCount] = useState<number>(0);
  
  // Alertes (avec persistance locale pour simuler la suppression)
  const [alerts, setAlerts] = useState<any[]>(() => {
    const saved = localStorage.getItem('admin_alerts');
    if (saved) return JSON.parse(saved);
    return []; // Pas d'alertes par défaut
  });

  useEffect(() => {
    localStorage.setItem('admin_alerts', JSON.stringify(alerts));
    setUnreadAlertsCount(alerts.length);
  }, [alerts]);

  // État pour la création d'organisation
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgType, setNewOrgType] = useState<OrganizationType>("fleet");
  const [isCreatingOrg, setIsCreatingOrg] = useState(false);

  // Fonction sécurisée pour le formatage de date
  const safeFormatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "Date inconnue";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Date invalide";
      return formatDistanceToNow(date, { addSuffix: true, locale: fr });
    } catch (e) {
      return "Erreur date";
    }
  };

  // Charger les données réelles
  useEffect(() => {
    const fetchData = async () => {
      setLoadingActivities(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        // 1. Récupérer les activités récentes
        const activitiesResult = await dataService.getRecentActivities(10);
        if (activitiesResult.data) {
          const formattedActivities = activitiesResult.data.slice(0, 5).map((act: any) => ({
            user: act.performed_by_name || "Système",
            action: act.details || `${act.action} ${act.target_name}`,
            time: safeFormatDate(act.timestamp),
            color: act.action === 'add' ? "text-green-500" : act.action === 'delete' ? "text-red-500" : "text-blue-500",
            rawTime: act.timestamp ? new Date(act.timestamp) : new Date()
          }));
          setRecentActivities(formattedActivities);
        }

        // 2. Récupérer les alertes de sécurité depuis la DB
        const alertsResult = await dataService.getSecurityAlerts();
        if (alertsResult.data) {
          setAlerts(alertsResult.data.map((a: any) => ({
            id: a.id,
            type: a.type,
            title: a.title,
            description: a.description,
            timestamp: new Date(a.created_at),
            severity: a.severity
          })));
        }

        // 3. Calculer les tendances
        const usersCountResult = await dataService.countUsers();
        const orgsCountResult = await dataService.countOrganizations(true);
        const activeCountResult = await dataService.countActiveUsers(7);
        
        const usersCount = usersCountResult.count;
        const orgsCount = orgsCountResult.count;
        const activeCount = activeCountResult.count;

        setActiveUsersCount(activeCount || 0);

        setTrends([
          { label: "Utilisateurs Totaux", value: usersCount.toString(), percent: "+5%", color: "bg-blue-500" },
          { label: "Organisations", value: orgsCount.toString(), percent: "+2%", color: "bg-purple-500" },
          { label: "Activité Système", value: "Normal", percent: "Stable", color: "bg-green-500" },
          { label: "Alertes Sécurité", value: (alertsResult.data?.length || 0).toString(), percent: "0%", color: "bg-orange-500" },
        ]);

      } catch (error) {
        // Erreur chargement dashboard (log sécurisé)
      } finally {
        setLoadingActivities(false);
      }
    };

    fetchData();
  }, []);

  const handleCreateOrg = async () => {
    if (!newOrgName.trim()) {
      toast.error("Le nom de l'organisation est requis");
      return;
    }

    setIsCreatingOrg(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Non connecté");

      // 1. Créer l'organisation
      const orgResult = await dataService.createOrganization({
        name: newOrgName,
        type: newOrgType,
        created_by: userData.user.id
      });

      if (orgResult.error || !orgResult.data) throw orgResult.error || new Error("Erreur création organisation");

      // 2. Ajouter le créateur comme admin
      const memberResult = await dataService.createOrganizationMember({
        organization_id: orgResult.data.id,
        user_id: userData.user.id,
        role: 'creator'
      });

      if (memberResult.error) throw memberResult.error;

      toast.success("Organisation créée avec succès !");
      setShowCreateOrgDialog(false);
      setNewOrgName("");
      // Rafraîchir les stats si nécessaire
    } catch (error: any) {
      console.error("Erreur création organisation:", error);
      toast.error(`Erreur: ${error.message}`);
    } finally {
      setIsCreatingOrg(false);
    }
  };
  
  // Statistiques dynamiques
  const stats = {
    totalUsers: trends[0]?.value || "...",
    activeUsers: activeUsersCount.toString(),
    totalOrganizations: trends[1]?.value || "...",
    systemHealth: 98,
    recentActivities: recentActivities.length,
    securityAlerts: alerts.length, // Utilise le state mis à jour depuis la DB
  };

  const handleMarkAlertsAsRead = async () => {
    try {
        const result = await dataService.markAlertsAsRead(alerts.map(a => a.id));

        if (result.error) throw result.error;

        setUnreadAlertsCount(0);
        setAlerts([]);
        setShowAlertsDialog(false);
        toast.success("Toutes les alertes ont été marquées comme lues");
    } catch (error) {
        // Erreur update alerts (log sécurisé)
        toast.error("Impossible de mettre à jour les alertes");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Fond animé */}
      <AnimatedBackground />

      <div className="relative z-10 container mx-auto p-6 space-y-6">
        {/* En-tête */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="space-y-1">
            <h1 className="text-4xl font-bold tracking-tight flex items-center gap-3">
              <motion.div
                className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-3d-strong"
                whileHover={{ rotate: 360, scale: 1.1 }}
                transition={{ duration: 0.6 }}
              >
                <Shield className="h-8 w-8 text-white" />
              </motion.div>
              Panneau d'Administration
            </h1>
            <p className="text-muted-foreground text-lg">
              Gestion complète du système • {companyName}
            </p>
          </div>
          {onClose && (
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                variant="outline"
                onClick={onClose}
                className="shadow-3d-strong glass-morphism"
              >
                Fermer
              </Button>
            </motion.div>
          )}
        </motion.div>

        {/* Statistiques principales */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatsCard
              title="Utilisateurs Totaux"
              value={stats.totalUsers}
              icon={Users}
              trend={12}
              color="bg-blue-500"
              delay={0.1}
            />
            <StatsCard
              title="Utilisateurs Actifs"
              value={stats.activeUsers}
              icon={UserCheck}
              trend={8}
              color="bg-green-500"
              delay={0.2}
            />
            <StatsCard
              title="Organisations"
              value={stats.totalOrganizations}
              icon={Building2}
              trend={5}
              color="bg-purple-500"
              delay={0.3}
            />
            <StatsCard
              title="Santé du Système"
              value={`${stats.systemHealth}%`}
              icon={Activity}
              trend={2}
              color="bg-emerald-500"
              delay={0.4}
            />
          </div>
        </motion.div>

        {/* Alertes de sécurité */}
        {stats.securityAlerts > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <Card3D glowEffect>
              <Card className="border-2 border-orange-500/50 bg-orange-500/5 shadow-3d-strong">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-orange-500 rounded-xl">
                      <AlertCircle className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">
                        {stats.securityAlerts} Alertes de Sécurité
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Des actions nécessitent votre attention
                      </p>
                    </div>
                    <Button variant="outline" className="shadow-3d-soft" onClick={() => setShowAlertsDialog(true)}>
                      <Eye className="mr-2 h-4 w-4" />
                      Voir les alertes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Card3D>
          </motion.div>
        )}

        {/* Onglets principaux */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card3D>
            <Card className="shadow-3d-floating glass-morphism-strong">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <CardHeader>
                  <TabsList className="grid w-full grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2 bg-muted/50 p-1">
                    <TabsTrigger 
                      value="overview" 
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Vue d'ensemble
                    </TabsTrigger>
                    <TabsTrigger 
                      value="users"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <UserCog className="h-4 w-4 mr-2" />
                      Utilisateurs
                    </TabsTrigger>
                    <TabsTrigger 
                      value="organizations"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <Building2 className="h-4 w-4 mr-2" />
                      Organisations
                    </TabsTrigger>
                    <TabsTrigger 
                      value="access"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <Lock className="h-4 w-4 mr-2" />
                      Accès
                    </TabsTrigger>
                    <TabsTrigger 
                      value="drive-sheet"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <FolderOpen className="h-4 w-4 mr-2" />
                      Drive / Sheet accès
                    </TabsTrigger>
                    <TabsTrigger 
                      value="history"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <History className="h-4 w-4 mr-2" />
                      Historique
                    </TabsTrigger>
                    <TabsTrigger 
                      value="monitoring"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      Monitoring
                    </TabsTrigger>
                    <TabsTrigger 
                      value="audit"
                      className="data-[state=active]:shadow-3d-soft"
                    >
                      <Database className="h-4 w-4 mr-2" />
                      Audit
                    </TabsTrigger>
                  </TabsList>
                </CardHeader>

                <CardContent className="pt-6">
                  {/* Vue d'ensemble */}
                  <TabsContent value="overview" className="space-y-6 mt-0">
                    <OverviewTab 
                      stats={stats} 
                      companyName={companyName}
                      recentActivities={recentActivities}
                      trends={trends}
                      loadingActivities={loadingActivities}
                      setActiveTab={setActiveTab}
                      setShowCreateOrgDialog={setShowCreateOrgDialog}
                    />
                  </TabsContent>

                  {/* Gestion des utilisateurs */}
                  <TabsContent value="users" className="mt-0">
                    <UserManagement 
                      currentUserRole={currentUser?.role as any} 
                      currentUserId={currentUser?.id}
                    />
                  </TabsContent>

                  {/* Gestion des organisations */}
                  <TabsContent value="organizations" className="mt-0">
                    <OrganizationManagement />
                  </TabsContent>

                  {/* Contrôle d'accès */}
                  <TabsContent value="access" className="mt-0">
                    <AccessControlPanel companyId={companyId} companyName={companyName} />
                  </TabsContent>

                  {/* Drive / Sheet accès */}
                  <TabsContent value="drive-sheet" className="mt-0">
                    <DriveSheetAccessTab defaultOrgId={companyId} />
                  </TabsContent>

                  {/* Historique */}
                  <TabsContent value="history" className="mt-0">
                    <HistoryPanel />
                  </TabsContent>

                  {/* Monitoring */}
                  <TabsContent value="monitoring" className="mt-0">
                    <SystemMonitoring />
                  </TabsContent>

                  {/* Logs d'audit */}
                  <TabsContent value="audit" className="mt-0">
                    <AuditLogs companyId={companyId} />
                  </TabsContent>
                </CardContent>
              </Tabs>
            </Card>
          </Card3D>
        </motion.div>
      </div>

      {/* Dialogue des alertes */}
      <AnimatePresence>
        {showAlertsDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-transparent flex items-center justify-center z-50 p-4"
            onClick={() => setShowAlertsDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
              <Card3D glowEffect>
                <Card className="w-full max-w-2xl shadow-3d-strong">
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-orange-500" />
                        Alertes de Sécurité
                      </CardTitle>
                      <CardDescription>Liste des alertes actuelles nécessitant votre attention</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAlertsDialog(false)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {alerts.map((alert, index) => (
                        <motion.div
                          key={alert.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start gap-3 p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors border border-border"
                        >
                          <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${alert.severity === "high" ? "bg-red-500 animate-pulse" : alert.severity === "medium" ? "bg-orange-500" : "bg-blue-500"}`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="font-medium text-sm">{alert.title}</p>
                              <Badge 
                                variant={alert.severity === "high" ? "destructive" : "secondary"}
                                className="flex-shrink-0"
                              >
                                {alert.severity === "high" ? "Haute" : alert.severity === "medium" ? "Moyenne" : "Basse"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{alert.description}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                              <Clock className="inline h-3 w-3 mr-1" />
                              {formatDateTimeFr(alert.timestamp)}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                  <CardContent className="pt-4 border-t">
                    <div className="flex justify-between gap-3">
                      <Button
                        variant="outline"
                        className="shadow-3d-soft"
                        onClick={() => setShowAlertsDialog(false)}
                      >
                        Fermer
                      </Button>
                      <Button className="shadow-3d-soft" onClick={handleMarkAlertsAsRead}>
                        Marquer comme lues
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Card3D>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialogue de création d'organisation */}
      <Dialog open={showCreateOrgDialog} onOpenChange={setShowCreateOrgDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une nouvelle organisation</DialogTitle>
            <DialogDescription>
              Ajoutez une nouvelle organisation à gérer. Vous serez automatiquement administrateur.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="orgName">Nom de l'organisation</Label>
              <Input
                id="orgName"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Ex: Ma Flotte Auto"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="orgType">Type d'organisation</Label>
              <Select 
                value={newOrgType} 
                onValueChange={(value) => setNewOrgType(value as OrganizationType)}
              >
                <SelectTrigger id="orgType">
                  <SelectValue placeholder="Choisir un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fleet">Gestion de Flotte</SelectItem>
                  <SelectItem value="mechanic">Atelier Mécanique</SelectItem>
                  <SelectItem value="transport">Transport</SelectItem>
                  <SelectItem value="dealership">Concessionnaire</SelectItem>
                  <SelectItem value="planning">Planning & Dispatch</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateOrgDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateOrg} disabled={isCreatingOrg}>
              {isCreatingOrg ? (
                <>
                  <Clock className="mr-2 h-4 w-4 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Créer
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Composant pour l'onglet Vue d'ensemble
interface OverviewTabProps {
  stats: any;
  companyName: string;
  recentActivities: any[];
  trends: any[];
  loadingActivities: boolean;
  setActiveTab: (tab: string) => void;
  setShowCreateOrgDialog: (show: boolean) => void;
}

function OverviewTab({ 
  stats, 
  companyName,
  recentActivities,
  trends,
  loadingActivities,
  setActiveTab,
  setShowCreateOrgDialog
}: OverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Activité récente */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card3D glowEffect>
          <Card className="shadow-3d-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Activité Récente
              </CardTitle>
              <CardDescription>Dernières actions enregistrées</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loadingActivities ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Chargement...</p>
                ) : recentActivities.length > 0 ? (
                  recentActivities.map((activity: any, index: number) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className={`mt-0.5 h-2 w-2 rounded-full ${activity.color.replace('text-', 'bg-')}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">{activity.user}</span> {activity.action}
                        </p>
                        <p className="text-xs text-muted-foreground">{activity.time}</p>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucune activité récente</p>
                )}
              </div>
            </CardContent>
          </Card>
        </Card3D>

        <Card3D glowEffect>
          <Card className="shadow-3d-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Tendances
              </CardTitle>
              <CardDescription>Statistiques globales</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loadingActivities ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Chargement...</p>
                ) : trends.length > 0 ? (
                  trends.map((trend: any, index: number) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-2 w-2 rounded-full ${trend.color}`} />
                        <div>
                          <p className="text-sm font-medium">{trend.label}</p>
                          <p className="text-xs text-muted-foreground">{trend.value}</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                        {trend.percent}
                      </Badge>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">Chargement des tendances...</p>
                )}
              </div>
            </CardContent>
          </Card>
        </Card3D>
      </div>

      {/* Actions rapides */}
      <Card3D>
        <Card className="shadow-3d-soft">
          <CardHeader>
            <CardTitle>Actions Rapides</CardTitle>
            <CardDescription>Raccourcis vers les fonctionnalités principales</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  className="w-full h-24 flex flex-col items-center justify-center gap-2 shadow-3d-soft hover:shadow-3d-strong transition-all"
                  onClick={() => setActiveTab("users")}
                >
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
                    <Users className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium">Ajouter un utilisateur</span>
                </Button>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  className="w-full h-24 flex flex-col items-center justify-center gap-2 shadow-3d-soft hover:shadow-3d-strong transition-all"
                  onClick={() => setShowCreateOrgDialog(true)}
                >
                  <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg">
                    <Building2 className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium">Créer une organisation</span>
                </Button>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  className="w-full h-24 flex flex-col items-center justify-center gap-2 shadow-3d-soft hover:shadow-3d-strong transition-all"
                  onClick={() => setActiveTab("access")}
                >
                  <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg">
                    <Shield className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium">Configurer les rôles</span>
                </Button>
              </motion.div>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  className="w-full h-24 flex flex-col items-center justify-center gap-2 shadow-3d-soft hover:shadow-3d-strong transition-all"
                  onClick={() => setActiveTab("monitoring")}
                >
                  <div className="p-2 bg-gradient-to-br from-gray-500 to-gray-600 rounded-lg">
                    <Settings className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-medium">Paramètres système</span>
                </Button>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </Card3D>
    </div>
  );
}

function DriveSheetAccessTab({ defaultOrgId = "" }: { defaultOrgId?: string }) {
  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>(defaultOrgId);
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [adding, setAdding] = useState(false);

  const fetchOrgs = useCallback(async () => {
    setLoadingOrgs(true);
    setLoadError(false);
    try {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name")
        .eq("is_deleted", false)
        .order("name");
      if (error) throw error;
      setOrgs(data ?? []);
    } catch {
      setLoadError(true);
      setOrgs([]);
      toast.error("Impossible de charger les organisations");
    } finally {
      setLoadingOrgs(false);
    }
  }, []);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  useEffect(() => {
    if (loadingOrgs || orgs.length === 0) return;
    const selectedExists = orgs.some((o) => o.id === selectedOrgId);
    if (selectedOrgId && !selectedExists) setSelectedOrgId("");
    else if (defaultOrgId && !selectedOrgId && orgs.some((o) => o.id === defaultOrgId))
      setSelectedOrgId(defaultOrgId);
  }, [loadingOrgs, orgs, defaultOrgId, selectedOrgId]);

  const handleAddMembersAsEditors = async () => {
    if (!selectedOrgId) {
      toast.error("Sélectionnez une organisation");
      return;
    }
    setAdding(true);
    try {
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/vehicle-history-sheet/add-org-drive-editors`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ organizationId: selectedOrgId }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error || "Erreur lors de l'ajout des éditeurs");
        return;
      }
      const added = (data as { added?: number }).added ?? 0;
      const errors = (data as { errors?: string[] }).errors ?? [];
      if (errors.length > 0 && added === 0) {
        toast.error(errors.slice(0, 2).join(" — ") || "Aucun membre avec email trouvé.");
      } else if (added > 0) {
        toast.success(`${added} membre(s) ajouté(s) comme éditeurs Drive.${errors.length ? ` ${errors.length} avertissement(s).` : ""}`);
      } else {
        toast.info(data?.message || "Aucun membre à ajouter.");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur réseau");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card3D glowEffect>
        <Card className="shadow-3d-soft">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              Drive / Sheet accès
            </CardTitle>
            <CardDescription>
              Stockage Google Drive et Google Sheets (historique flotte, Sheets d&apos;organisation).
              Configuration et droits d&apos;accès.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-muted/50 p-4 space-y-3 text-sm">
              <p className="font-medium flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4" />
                Structure universal-storage
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                <li><strong>Racine</strong> : <code className="text-xs bg-muted px-1 rounded">PARENT_FOLDER_ID</code> (ou défaut)</li>
                <li><strong>Par organisation</strong> : [Nom org] → Historique interventions → [IMMAT]</li>
                <li><strong>Sheet par véhicule</strong> : fichier <code className="text-xs bg-muted px-1 rounded">Historique</code> dans le dossier immat</li>
              </ul>
            </div>
            <div className="rounded-lg bg-muted/50 p-4 space-y-2 text-sm">
              <p className="font-medium">Éditeurs actuels</p>
              <p className="text-muted-foreground">
                Compte de service (création / écriture) et, si configuré, <code className="text-xs bg-muted px-1 rounded">DRIVE_STORAGE_OWNER_EMAIL</code>.
                Les membres d&apos;organisation ne sont pas ajoutés automatiquement comme éditeurs Drive.
              </p>
            </div>

            <div className="rounded-lg border border-border p-4 space-y-3">
              <p className="font-medium">Accorder l&apos;accès Drive aux membres</p>
              <p className="text-sm text-muted-foreground">
                Choisissez une organisation : ses membres (avec email dans leur profil) seront ajoutés comme <strong>éditeurs</strong> sur le dossier Drive de l&apos;organisation.
              </p>
              {loadingOrgs ? (
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Chargement des organisations…
                </p>
              ) : loadError ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm text-destructive">Erreur lors du chargement.</p>
                  <Button type="button" variant="outline" size="sm" onClick={fetchOrgs}>
                    Réessayer
                  </Button>
                </div>
              ) : orgs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Aucune organisation. Créez-en une dans l&apos;onglet <strong>Organisations</strong>.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="flex h-9 w-full min-w-[200px] max-w-[280px] rounded-md border border-input bg-input-background px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Choisir une organisation"
                  >
                    <option value="">Sélectionner une organisation</option>
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    onClick={handleAddMembersAsEditors}
                    disabled={adding || !selectedOrgId}
                  >
                    {adding ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Ajouter les membres comme éditeurs Drive
                  </Button>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Voir <code className="bg-muted px-1 rounded">docs/HISTORIQUE-FLOTTE-SETUP.md</code> pour la configuration détaillée (racine, quota, partage).
            </p>
          </CardContent>
        </Card>
      </Card3D>
    </div>
  );
}

// StatsCard reste inchangé
function StatsCard({ title, value, icon: Icon, trend, color, delay }: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
    >
      <Card3D glowEffect>
        <Card className="shadow-3d-soft">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{title}</p>
                <p className="text-3xl font-bold">{value}</p>
                <p className="text-xs text-green-500 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  +{trend}% ce mois
                </p>
              </div>
              <div className={`p-4 ${color} rounded-2xl shadow-3d-soft`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </Card3D>
    </motion.div>
  );
}
