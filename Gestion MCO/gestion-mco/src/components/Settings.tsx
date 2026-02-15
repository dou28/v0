import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Badge } from "./ui/badge";
import {
  Settings as SettingsIcon,
  Save,
  Bell,
  Shield,
  Palette,
  Globe,
  Mail,
  Lock,
  Eye,
  Database,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [orgId, setOrgId] = useState<string | null>(null);
  
  const [settings, setSettings] = useState({
    // Général
    companyName: "",
    language: "fr",
    timezone: "Europe/Paris",
    dateFormat: "dd/MM/yyyy",
    
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    notifyVehicleExpiry: true,
    notifyDriverLicense: true,
    notifyMaintenanceDue: true,
    notifyLowBudget: false,
    
    // Sécurité
    twoFactorAuth: false,
    sessionTimeout: "30",
    passwordExpiry: "90",
    
    // Apparence
    theme: "system",
    compactMode: false,
    showAnimations: true,
    
    // Données
    autoBackup: true,
    backupFrequency: "daily",
    retentionPeriod: "365",
  });

  const [showDangerZone, setShowDangerZone] = useState(false);

  // Charger les paramètres depuis Supabase
  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Récupérer l'organisation
        const { data: memberData } = await supabase
          .from('organization_members')
          .select('organization_id, organizations(name)')
          .eq('user_id', user.id)
          .maybeSingle();
        
        const organizationId = memberData?.organization_id;
        const orgName = memberData?.organizations?.name || "";

        if (organizationId) {
          setOrgId(organizationId);
          setSettings(prev => ({ ...prev, companyName: orgName }));

          // Récupérer les settings spécifiques
          const { data: settingsData, error } = await supabase
            .from('organization_settings')
            .select('settings')
            .eq('organization_id', organizationId)
            .maybeSingle();

          if (settingsData?.settings) {
            setSettings(prev => ({ ...prev, ...settingsData.settings }));
          }
        }
      } catch (error) {
        console.error("Erreur chargement paramètres:", error);
        toast.error("Impossible de charger les paramètres");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!orgId) {
      toast.error("Aucune organisation détectée");
      return;
    }

    setSaving(true);
    try {
      // 1. Sauvegarder le nom de l'organisation dans la table organizations
      if (settings.companyName) {
        await supabase
          .from('organizations')
          .update({ name: settings.companyName })
          .eq('id', orgId);
      }

      // 2. Sauvegarder les autres préférences dans organization_settings
      const { error } = await supabase
        .from('organization_settings')
        .upsert({
          organization_id: orgId,
          settings: settings,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      toast.success("Paramètres sauvegardés avec succès");
    } catch (error: any) {
      console.error("Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    if (!orgId) {
      toast.error("Organisation non définie");
      return;
    }

    try {
      toast.info("Export des données en cours...");

      // Récupérer toutes les données de l'organisation
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('*')
        .eq('organization_id', orgId);

      const { data: drivers, error: driversError } = await supabase
        .from('drivers')
        .select('*')
        .eq('organization_id', orgId);

      const { data: interventions, error: interventionsError } = await supabase
        .from('interventions')
        .select('*')
        .eq('organization_id', orgId);

      const { data: notes, error: notesError } = await supabase
        .from('notes')
        .select('*')
        .eq('organization_id', orgId);

      if (vehiclesError || driversError || interventionsError || notesError) {
        throw new Error("Erreur lors de la récupération des données");
      }

      const exportData = {
        exportDate: new Date().toISOString(),
        organizationId: orgId,
        vehicles: vehicles || [],
        drivers: drivers || [],
        interventions: interventions || [],
        notes: notes || []
      };

      // Créer et télécharger le fichier JSON
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export-gestion-flotte-${new Date().getTime()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Données exportées avec succès");
    } catch (error) {
      console.error("Erreur lors de l'export:", error);
      toast.error("Erreur lors de l'export des données");
    }
  };

  const handleImportData = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        toast.info("Import des données en cours...");
        const content = await file.text();
        const importData = JSON.parse(content);

        // Valider la structure
        if (!importData.vehicles && !importData.drivers) {
          toast.error("Format de fichier invalide");
          return;
        }

        if (!orgId) {
          toast.error("Organisation non définie");
          return;
        }

        // Importer les données (avec organization_id)
        if (importData.vehicles && importData.vehicles.length > 0) {
          for (const vehicle of importData.vehicles) {
            const { error } = await supabase
              .from('vehicles')
              .upsert({ ...vehicle, organization_id: orgId });
            if (error) console.error("Erreur import véhicule:", error);
          }
        }

        if (importData.drivers && importData.drivers.length > 0) {
          for (const driver of importData.drivers) {
            const { error } = await supabase
              .from('drivers')
              .upsert({ ...driver, organization_id: orgId });
            if (error) console.error("Erreur import chauffeur:", error);
          }
        }

        toast.success("Données importées avec succès");
        setTimeout(() => window.location.reload(), 1500);
      } catch (error) {
        console.error("Erreur lors de l'import:", error);
        toast.error("Erreur lors de l'import du fichier");
      }
    };
    fileInput.click();
  };

  const handleResetSettings = async () => {
    if (confirm("Êtes-vous sûr de vouloir réinitialiser tous les paramètres ?")) {
       // Reset local state to defaults (keeping company name)
       setSettings(prev => ({
         ...prev,
         language: "fr",
         timezone: "Europe/Paris",
         dateFormat: "dd/MM/yyyy",
         emailNotifications: true,
         pushNotifications: true,
         // ... autres defaults
       }));
       await handleSave(); // Sauvegarder les defaults
       toast.success("Paramètres réinitialisés");
    }
  };

  const handleDeleteAllData = async () => {
    const confirmation = prompt(
      'Cette action est IRRÉVERSIBLE et supprimera toutes vos données.\n\nPour confirmer, tapez "SUPPRIMER TOUT" :'
    );

    if (confirmation === "SUPPRIMER TOUT") {
      if (!orgId) {
        toast.error("Organisation non définie");
        return;
      }

      try {
        setSaving(true);

        // Supprimer dans l'ordre (respecter les contraintes FK)
        const { error: interventionsError } = await supabase
          .from('interventions')
          .delete()
          .eq('organization_id', orgId);

        if (interventionsError) throw interventionsError;

        const { error: driversError } = await supabase
          .from('drivers')
          .delete()
          .eq('organization_id', orgId);

        if (driversError) throw driversError;

        const { error: vehiclesError } = await supabase
          .from('vehicles')
          .delete()
          .eq('organization_id', orgId);

        if (vehiclesError) throw vehiclesError;

        const { error: notesError } = await supabase
          .from('notes')
          .delete()
          .eq('organization_id', orgId);

        if (notesError) throw notesError;

        toast.success("Toutes les données ont été supprimées avec succès");

        // Recharger la page après suppression
        setTimeout(() => window.location.reload(), 1500);
      } catch (error) {
        console.error("Erreur lors de la suppression des données:", error);
        toast.error("Erreur lors de la suppression des données");
      } finally {
        setSaving(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 settings-container max-w-full overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl tracking-tight">Paramètres</h2>
          <p className="text-muted-foreground">
            Configuration de votre gestion de flotte
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="shadow-3d-strong flex-shrink-0">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Sauvegarder
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 w-full">
        {/* Left Column - Main Settings */}
        <div className="xl:col-span-2 space-y-6">
          {/* Général */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-3d-strong">
                  <Globe className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Général</h3>
                  <p className="text-sm text-muted-foreground">
                    Paramètres généraux de l'application
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Nom de l'entreprise</Label>
                  <Input
                    id="companyName"
                    value={settings.companyName}
                    onChange={(e) =>
                      setSettings({ ...settings, companyName: e.target.value })
                    }
                    className="shadow-3d-strong"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="language">Langue</Label>
                    <Select
                      value={settings.language}
                      onValueChange={(value) =>
                        setSettings({ ...settings, language: value })
                      }
                    >
                      <SelectTrigger id="language" className="shadow-3d-strong">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fr">Français</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dateFormat">Format de date</Label>
                    <Select
                      value={settings.dateFormat}
                      onValueChange={(value) =>
                        setSettings({ ...settings, dateFormat: value })
                      }
                    >
                      <SelectTrigger id="dateFormat" className="shadow-3d-strong">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dd/MM/yyyy">JJ/MM/AAAA (04/01/2026)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </Card>
          </Card3D>

          {/* Notifications */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-3d-strong">
                  <Bell className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Notifications</h3>
                  <p className="text-sm text-muted-foreground">
                    Gérez vos préférences de notifications
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-medium mb-3">Alertes automatiques pour la flotte</p>

                <div className="flex items-center justify-between py-2">
                  <Label htmlFor="notifyVehicleExpiry" className="text-sm cursor-pointer">
                    Expiration des contrôles techniques
                  </Label>
                  <Switch
                    id="notifyVehicleExpiry"
                    checked={settings.notifyVehicleExpiry}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, notifyVehicleExpiry: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-2">
                  <Label htmlFor="notifyDriverLicense" className="text-sm cursor-pointer">
                    Renouvellement permis/visites chauffeurs
                  </Label>
                  <Switch
                    id="notifyDriverLicense"
                    checked={settings.notifyDriverLicense}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, notifyDriverLicense: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between py-2">
                  <Label htmlFor="notifyMaintenanceDue" className="text-sm cursor-pointer">
                    Maintenance à venir
                  </Label>
                  <Switch
                    id="notifyMaintenanceDue"
                    checked={settings.notifyMaintenanceDue}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, notifyMaintenanceDue: checked })
                    }
                  />
                </div>
              </div>
            </Card>
          </Card3D>

          {/* Sécurité */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-3d-strong">
                  <Shield className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Sécurité</h3>
                  <p className="text-sm text-muted-foreground">
                    Renforcez la sécurité de votre compte
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sessionTimeout">Délai d'expiration de session (minutes)</Label>
                  <Input
                    id="sessionTimeout"
                    type="number"
                    value={settings.sessionTimeout}
                    onChange={(e) =>
                      setSettings({ ...settings, sessionTimeout: e.target.value })
                    }
                    className="shadow-3d-strong"
                  />
                  <p className="text-xs text-muted-foreground">
                    Durée avant déconnexion automatique
                  </p>
                </div>

                <div className="pt-2">
                  <Button variant="outline" className="w-full shadow-3d-strong">
                    <Lock className="mr-2 h-4 w-4" />
                    Changer le mot de passe
                  </Button>
                </div>
              </div>
            </Card>
          </Card3D>

          {/* Apparence */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-pink-500 to-pink-600 rounded-lg shadow-3d-strong">
                  <Palette className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Apparence</h3>
                  <p className="text-sm text-muted-foreground">
                    Personnalisez l'interface de l'application
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="theme">Thème de l'interface</Label>
                  <Select
                    value={settings.theme}
                    onValueChange={(value) =>
                      setSettings({ ...settings, theme: value })
                    }
                  >
                    <SelectTrigger id="theme" className="shadow-3d-strong">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">Système</SelectItem>
                      <SelectItem value="light">Clair</SelectItem>
                      <SelectItem value="dark">Sombre</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Personnalise l'apparence de l'application
                  </p>
                </div>
              </div>
            </Card>
          </Card3D>
        </div>

        {/* Right Column - Data & Danger Zone */}
        <div className="space-y-6">
          {/* Données */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-3d-strong">
                  <Database className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl">Données</h3>
                  <p className="text-sm text-muted-foreground">
                    Gestion et sauvegarde
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-muted-foreground mb-3">
                  Sauvegardez et gérez vos données de flotte
                </p>

                <Button
                  variant="outline"
                  className="w-full shadow-3d-strong"
                  onClick={handleExportData}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Exporter les données
                </Button>

                <Button
                  variant="outline"
                  className="w-full shadow-3d-strong"
                  onClick={handleImportData}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Importer des données
                </Button>
              </div>
            </Card>
          </Card3D>

          {/* Zone de danger */}
          <Card3D>
            <Card className="p-6 shadow-3d-strong border-2 border-red-500/20 glass-morphism">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-3d-strong">
                  <AlertTriangle className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-xl text-red-600">Zone de danger</h3>
                  <p className="text-sm text-muted-foreground">
                    Actions irréversibles
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full border-orange-500/20 hover:bg-orange-500/10"
                  onClick={handleResetSettings}
                >
                  <SettingsIcon className="mr-2 h-4 w-4" />
                  Réinitialiser les paramètres
                </Button>

                <Button
                  variant="outline"
                  className="w-full border-red-500/20 hover:bg-red-500/10 text-red-600"
                  onClick={() => setShowDangerZone(!showDangerZone)}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  {showDangerZone ? "Masquer" : "Afficher"} les actions dangereuses
                </Button>

                <AnimatePresence>
                  {showDangerZone && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <Button
                        variant="destructive"
                        className="w-full"
                        onClick={handleDeleteAllData}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Supprimer toutes les données
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Card>
          </Card3D>

          {/* Info */}
          <Card className="p-3 bg-blue-500/10 border-blue-500/20">
            <p className="text-xs text-blue-600">
              💡 Cliquez sur "Sauvegarder" en haut pour appliquer vos modifications
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
