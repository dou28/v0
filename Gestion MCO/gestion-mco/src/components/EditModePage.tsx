import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Edit3, Save, Eye, Lock, Loader2, Palette, Image, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useEditMode } from "../contexts/EditModeContext";
import { saveUserSettings } from "../utils/supabase/helpers";
import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase/client";
import { useData } from "../contexts/DataContext";

export function EditModePage() {
  const { isEditMode, setIsEditMode, settings, setSettings } = useEditMode();
  const { organizationId } = useData();
  const [loading, setLoading] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  
  // État pour la mise en forme de l'entreprise
  const [branding, setBranding] = useState({
    primaryColor: "#6366f1", // Indigo par défaut
    secondaryColor: "#8b5cf6", // Purple par défaut
    accentColor: "#06b6d4", // Cyan par défaut
    logoUrl: "",
    companyName: "",
  });

  useEffect(() => {
    // Récupérer l'utilisateur actuel
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  // Charger la mise en forme sauvegardée
  useEffect(() => {
    const loadBranding = async () => {
      if (!organizationId) return;

      try {
        const { data, error } = await supabase
          .from('organization_settings')
          .select('settings')
          .eq('organization_id', organizationId)
          .single();

        if (data && data.settings && data.settings.branding) {
          setBranding({
            primaryColor: data.settings.branding.primaryColor || "#6366f1",
            secondaryColor: data.settings.branding.secondaryColor || "#8b5cf6",
            accentColor: data.settings.branding.accentColor || "#06b6d4",
            logoUrl: data.settings.branding.logoUrl || "",
            companyName: data.settings.branding.companyName || "",
          });
        }
      } catch (e) {
        console.error("Erreur chargement branding:", e);
      }
    };

    loadBranding();
  }, [organizationId]);

  const handleSave = async () => {
    if (!userId) {
      toast.error("Utilisateur non connecté");
      return;
    }

    try {
      setLoading(true);
      console.log("💾 Sauvegarde configuration mode édition:", { isEditMode, settings });

      // Sauvegarder dans Supabase
      const success = await saveUserSettings(userId, {
        edit_mode_enabled: isEditMode,
        edit_mode_settings: settings,
      });

      if (success) {
        toast.success("Configuration sauvegardée !");
      } else {
        toast.error("Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("❌ Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBranding = async () => {
    if (!organizationId) {
      toast.error("Aucune organisation sélectionnée");
      return;
    }

    try {
      setSavingBranding(true);

      // Récupérer les settings existants
      const { data: existingData } = await supabase
        .from('organization_settings')
        .select('settings')
        .eq('organization_id', organizationId)
        .single();

      const newSettings = {
        ...(existingData?.settings || {}),
        branding: branding
      };

      const { error } = await supabase
        .from('organization_settings')
        .upsert({
          organization_id: organizationId,
          settings: newSettings,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      toast.success("Mise en forme sauvegardée !");
    } catch (error) {
      console.error("❌ Erreur sauvegarde branding:", error);
      toast.error("Erreur lors de la sauvegarde de la mise en forme");
    } finally {
      setSavingBranding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl">
            <Edit3 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Mode Édition</h2>
            <p className="text-muted-foreground">Activez l'édition avancée des éléments</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className={isEditMode ? "bg-green-500/20 text-green-300 border-green-500/30" : "bg-gray-500/20 text-gray-300 border-gray-500/30"}>
            {isEditMode ? "Activé" : "Désactivé"}
          </Badge>
          <Switch checked={isEditMode} onCheckedChange={setIsEditMode} />
        </div>
      </motion.div>

      {/* Configuration */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Lock className="h-5 w-5 text-purple-400" />
              Permissions d'édition
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/30 border border-white/5">
                <div className="space-y-0.5">
                  <Label htmlFor="dashboard-edit">Éditer le Dashboard</Label>
                  <p className="text-sm text-muted-foreground">Déplacer et redimensionner les widgets</p>
                </div>
                <Switch
                  id="dashboard-edit"
                  checked={settings.allowDashboardEdit}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowDashboardEdit: checked })}
                  disabled={!isEditMode}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/30 border border-white/5">
                <div className="space-y-0.5">
                  <Label htmlFor="budget-edit">Éditer les Budgets</Label>
                  <p className="text-sm text-muted-foreground">Modifier les montants directement</p>
                </div>
                <Switch
                  id="budget-edit"
                  checked={settings.allowBudgetEdit}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowBudgetEdit: checked })}
                  disabled={!isEditMode}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/30 border border-white/5">
                <div className="space-y-0.5">
                  <Label htmlFor="category-edit">Éditer les Catégories</Label>
                  <p className="text-sm text-muted-foreground">Créer et supprimer rapidement</p>
                </div>
                <Switch
                  id="category-edit"
                  checked={settings.allowCategoryEdit}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowCategoryEdit: checked })}
                  disabled={!isEditMode}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/30 border border-white/5">
                <div className="space-y-0.5">
                  <Label htmlFor="transaction-edit">Éditer les Transactions</Label>
                  <p className="text-sm text-muted-foreground">Modification inline dans les listes</p>
                </div>
                <Switch
                  id="transaction-edit"
                  checked={settings.allowTransactionEdit}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowTransactionEdit: checked })}
                  disabled={!isEditMode}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/30 border border-white/5">
                <div className="space-y-0.5">
                  <Label htmlFor="advanced-tools">Outils Avancés</Label>
                  <p className="text-sm text-muted-foreground">Afficher les options de développeur</p>
                </div>
                <Switch
                  id="advanced-tools"
                  checked={settings.showAdvancedTools}
                  onCheckedChange={(checked) => setSettings({ ...settings, showAdvancedTools: checked })}
                  disabled={!isEditMode}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-white/10">
            <Button onClick={handleSave} disabled={loading} className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
              {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Enregistrer la configuration
            </Button>
            <Button variant="outline" className="border-white/10">
              <Eye className="h-4 w-4 mr-2" />
              Aperçu
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Mise en forme de l'entreprise */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Palette className="h-5 w-5 text-purple-400" />
              Mise en forme de l'entreprise
            </h3>

            <div className="space-y-4">
              {/* Nom de l'entreprise */}
              <div className="space-y-2">
                <Label htmlFor="company-name">Nom de l'entreprise</Label>
                <Input
                  id="company-name"
                  value={branding.companyName}
                  onChange={(e) => setBranding({ ...branding, companyName: e.target.value })}
                  placeholder="Nom affiché dans l'interface"
                  className="bg-slate-800/50 border-white/10"
                />
              </div>

              {/* Logo URL */}
              <div className="space-y-2">
                <Label htmlFor="logo-url" className="flex items-center gap-2">
                  <Image className="h-4 w-4" />
                  URL du logo
                </Label>
                <Input
                  id="logo-url"
                  value={branding.logoUrl}
                  onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
                  placeholder="https://exemple.com/logo.png"
                  className="bg-slate-800/50 border-white/10"
                />
                {branding.logoUrl && (
                  <div className="mt-2 p-2 bg-slate-800/30 rounded-lg">
                    <img 
                      src={branding.logoUrl} 
                      alt="Aperçu logo" 
                      className="max-h-16 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Couleur primaire */}
              <div className="space-y-2">
                <Label htmlFor="primary-color" className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Couleur primaire
                </Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="primary-color"
                    type="color"
                    value={branding.primaryColor}
                    onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                    className="w-20 h-10 cursor-pointer bg-slate-800/50 border-white/10"
                  />
                  <Input
                    type="text"
                    value={branding.primaryColor}
                    onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                    placeholder="#6366f1"
                    className="flex-1 bg-slate-800/50 border-white/10 font-mono"
                  />
                  <div 
                    className="w-12 h-12 rounded-lg border-2 border-white/20"
                    style={{ backgroundColor: branding.primaryColor }}
                  />
                </div>
              </div>

              {/* Couleur secondaire */}
              <div className="space-y-2">
                <Label htmlFor="secondary-color">Couleur secondaire</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="secondary-color"
                    type="color"
                    value={branding.secondaryColor}
                    onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                    className="w-20 h-10 cursor-pointer bg-slate-800/50 border-white/10"
                  />
                  <Input
                    type="text"
                    value={branding.secondaryColor}
                    onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                    placeholder="#8b5cf6"
                    className="flex-1 bg-slate-800/50 border-white/10 font-mono"
                  />
                  <div 
                    className="w-12 h-12 rounded-lg border-2 border-white/20"
                    style={{ backgroundColor: branding.secondaryColor }}
                  />
                </div>
              </div>

              {/* Couleur d'accent */}
              <div className="space-y-2">
                <Label htmlFor="accent-color">Couleur d'accent</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="accent-color"
                    type="color"
                    value={branding.accentColor}
                    onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                    className="w-20 h-10 cursor-pointer bg-slate-800/50 border-white/10"
                  />
                  <Input
                    type="text"
                    value={branding.accentColor}
                    onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                    placeholder="#06b6d4"
                    className="flex-1 bg-slate-800/50 border-white/10 font-mono"
                  />
                  <div 
                    className="w-12 h-12 rounded-lg border-2 border-white/20"
                    style={{ backgroundColor: branding.accentColor }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-white/10">
            <Button 
              onClick={handleSaveBranding} 
              disabled={savingBranding || !organizationId}
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              {savingBranding ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Sauvegarder la mise en forme
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card className="p-4 bg-blue-500/10 backdrop-blur-xl border-blue-500/30 shadow-lg">
          <p className="text-sm text-blue-300">
            💡 <strong>Astuce :</strong> Le mode édition vous permet de personnaliser votre interface en temps réel. Activez-le pour accéder aux fonctionnalités avancées.
          </p>
        </Card>
      </motion.div>
    </div>
  );
}
