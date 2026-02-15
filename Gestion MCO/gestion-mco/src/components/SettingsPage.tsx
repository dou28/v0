import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Settings, Bell, Moon, Globe, Save, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getUserSettings, saveUserSettings } from "../utils/supabase/helpers";
import { clearAllSiteData } from "../utils/cache";
import { supabase } from "../utils/supabase/client";

export function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [settings, setSettings] = useState({
    theme: "system" as "light" | "dark" | "system",
    language: "fr",
    email_notifications: true,
    push_notifications: false,
    weekly_report: true,
    monthly_report: true,
  });

  // Charger les paramètres depuis Supabase au montage
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      
      // Récupérer l'utilisateur connecté
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Vous devez être connecté");
        return;
      }
      
      setUserId(user.id);
      console.log("👤 User ID:", user.id);
      
      // Charger les paramètres depuis Supabase
      const userSettings = await getUserSettings(user.id);
      
      if (userSettings) {
        setSettings({
          theme: userSettings.theme,
          language: userSettings.language,
          email_notifications: userSettings.email_notifications,
          push_notifications: userSettings.push_notifications,
          weekly_report: userSettings.weekly_report,
          monthly_report: userSettings.monthly_report,
        });
        console.log("✅ Paramètres chargés depuis Supabase:", userSettings);
      }
    } catch (error) {
      console.error("❌ Erreur chargement paramètres:", error);
      toast.error("Erreur lors du chargement des paramètres");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!userId) {
      toast.error("Utilisateur non connecté");
      return;
    }

    try {
      setSaving(true);
      console.log("💾 Sauvegarde des paramètres...", settings);
      
      // Sauvegarder dans Supabase
      const success = await saveUserSettings(userId, settings);
      
      if (success) {
        // Sauvegarder aussi en localStorage pour accès rapide
        localStorage.setItem("app-settings", JSON.stringify(settings));
        toast.success("Paramètres enregistrés avec succès !");
      } else {
        toast.error("Erreur lors de la sauvegarde");
      }
    } catch (error) {
      console.error("❌ Erreur sauvegarde:", error);
      toast.error("Erreur lors de la sauvegarde des paramètres");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-3xl font-bold tracking-tight">Paramètres</h2>
        <p className="text-muted-foreground">Configurez vos préférences</p>
      </motion.div>

      {loading ? (
        <Card className="p-12 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="ml-3 text-muted-foreground">Chargement des paramètres...</span>
        </Card>
      ) : (
        <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl">
                <Moon className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Apparence</h3>
                <p className="text-sm text-muted-foreground">Personnalisez l'interface</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="theme">Thème</Label>
                  <p className="text-sm text-muted-foreground">Choisissez votre thème préféré</p>
                </div>
                <Select 
                  value={settings.theme} 
                  onValueChange={(value: any) => {
                    console.log("🎨 Changement de thème:", value);
                    setSettings({ ...settings, theme: value });
                  }}
                >
                  <SelectTrigger className="w-32 bg-slate-800/50 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Clair</SelectItem>
                    <SelectItem value="dark">Sombre</SelectItem>
                    <SelectItem value="system">Système</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div>
                  <Label htmlFor="language">Langue</Label>
                  <p className="text-sm text-muted-foreground">Interface utilisateur</p>
                </div>
                <Select 
                  value={settings.language} 
                  onValueChange={(value) => {
                    console.log("🌍 Changement de langue:", value);
                    setSettings({ ...settings, language: value });
                  }}
                >
                  <SelectTrigger className="w-32 bg-slate-800/50 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">🇫🇷 Français</SelectItem>
                    <SelectItem value="en">🇬🇧 English</SelectItem>
                    <SelectItem value="es">🇪🇸 Español</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Notifications */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-6 bg-white/10 backdrop-blur-xl border-white/10 shadow-2xl space-y-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl">
                <Bell className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Notifications</h3>
                <p className="text-sm text-muted-foreground">Gérez vos alertes</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notif">Notifications email</Label>
                  <p className="text-sm text-muted-foreground">Recevoir des emails</p>
                </div>
                <Switch
                  id="email-notif"
                  checked={settings.email_notifications}
                  onCheckedChange={(checked) => setSettings({ ...settings, email_notifications: checked })}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="space-y-0.5">
                  <Label htmlFor="push-notif">Notifications push</Label>
                  <p className="text-sm text-muted-foreground">Alertes en temps réel</p>
                </div>
                <Switch
                  id="push-notif"
                  checked={settings.push_notifications}
                  onCheckedChange={(checked) => setSettings({ ...settings, push_notifications: checked })}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="space-y-0.5">
                  <Label htmlFor="weekly-report">Rapport hebdomadaire</Label>
                  <p className="text-sm text-muted-foreground">Chaque lundi</p>
                </div>
                <Switch
                  id="weekly-report"
                  checked={settings.weekly_report}
                  onCheckedChange={(checked) => setSettings({ ...settings, weekly_report: checked })}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <div className="space-y-0.5">
                  <Label htmlFor="monthly-report">Rapport mensuel</Label>
                  <p className="text-sm text-muted-foreground">Premier du mois</p>
                </div>
                <Switch
                  id="monthly-report"
                  checked={settings.monthly_report}
                  onCheckedChange={(checked) => setSettings({ ...settings, monthly_report: checked })}
                />
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Réinitialisation (Clear site data) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
      >
        <Card className="p-6 bg-white/5 backdrop-blur-xl border-red-500/30 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
              <Trash2 className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-red-400">Réinitialiser l’application</h3>
              <p className="text-sm text-muted-foreground">Vider tout le stockage local et forcer le rechargement (nouveaux designs et données)</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const ok = window.confirm(
                "Vider tout le stockage (localStorage, cookies, cache, Service Workers) et recharger l’application ? Vous serez déconnecté."
              );
              if (ok) {
                toast.info("Réinitialisation en cours…");
                clearAllSiteData();
              }
            }}
            className="w-full sm:w-auto border-red-500/50 text-red-400 hover:bg-red-500/20 hover:text-red-300 hover:border-red-400 bg-red-500/5 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Vider le site et recharger
          </Button>
        </Card>
      </motion.div>

      {/* Save Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex justify-end"
      >
        <Button 
          onClick={handleSave} 
          disabled={saving}
          className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 shadow-lg"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Sauvegarde...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Enregistrer les modifications
            </>
          )}
        </Button>
      </motion.div>
        </>
      )}
    </div>
  );
}
