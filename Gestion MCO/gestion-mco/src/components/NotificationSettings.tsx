import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Bell, Mail, Save, Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/utils/supabase/client";
import { useData } from "../contexts/DataContext";

interface NotificationConfig {
  // Alertes véhicules
  ct_enabled: boolean;
  ct_days_before: number;
  
  visite_periodique_enabled: boolean;
  visite_periodique_days_before: number;
  
  vidange_enabled: boolean;
  vidange_km_before: number;
  
  distribution_enabled: boolean;
  distribution_km_before: number;
  
  courroie_enabled: boolean;
  courroie_km_before: number;
  
  // Alertes chauffeurs
  birthday_enabled: boolean;
  birthday_days_before: number;
  
  visite_medicale_enabled: boolean;
  visite_medicale_days_before: number;
  
  sistel_enabled: boolean;
  sistel_days_before: number;
  
  fco_enabled: boolean;
  fco_days_before: number;
  
  carte_pro_enabled: boolean;
  carte_pro_days_before: number;
  
  // Configuration emails
  email_enabled: boolean;
  email_recipients: string[]; // Liste d'emails séparés par des virgules
}

const DEFAULT_CONFIG: NotificationConfig = {
  ct_enabled: true,
  ct_days_before: 30,
  
  visite_periodique_enabled: true,
  visite_periodique_days_before: 30,
  
  vidange_enabled: true,
  vidange_km_before: 5000,
  
  distribution_enabled: true,
  distribution_km_before: 40000,
  
  courroie_enabled: true,
  courroie_km_before: 20000,
  
  birthday_enabled: true,
  birthday_days_before: 7,
  
  visite_medicale_enabled: true,
  visite_medicale_days_before: 30,
  
  sistel_enabled: true,
  sistel_days_before: 30,
  
  fco_enabled: true,
  fco_days_before: 30,
  
  carte_pro_enabled: true,
  carte_pro_days_before: 30,
  
  email_enabled: false,
  email_recipients: [],
};

export function NotificationSettings() {
  const { organizationId } = useData();
  const [config, setConfig] = useState<NotificationConfig>(DEFAULT_CONFIG);
  const [emailInput, setEmailInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Charger la configuration depuis Supabase
  useEffect(() => {
    const loadConfig = async () => {
      if (!organizationId) return;

      const { data, error } = await supabase
        .from('organization_settings')
        .select('settings')
        .eq('organization_id', organizationId)
        .single();

      // La colonne 'settings' est un JSONB qui peut contenir 'notification_config'
      const notificationConfig = data?.settings?.notification_config;
      if (notificationConfig) {
        setConfig({ ...DEFAULT_CONFIG, ...notificationConfig });
      }
    };

    loadConfig();
  }, [organizationId]);

  // Sauvegarder la configuration
  const handleSave = async () => {
    if (!organizationId) return;

    setLoading(true);
    try {
      // Récupérer les settings existants
      const { data: existingData } = await supabase
        .from('organization_settings')
        .select('settings')
        .eq('organization_id', organizationId)
        .single();

      // Fusionner avec la nouvelle config de notifications dans settings
      const updatedSettings = {
        ...(existingData?.settings || {}),
        notification_config: config
      };
      
      const { error } = await supabase
        .from('organization_settings')
        .upsert({
          organization_id: organizationId,
          settings: updatedSettings,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      toast.success("Configuration des notifications sauvegardée !");
    } catch (error: any) {
      toast.error("Erreur : " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Ajouter un email
  const handleAddEmail = () => {
    const trimmedEmail = emailInput.trim();
    if (!trimmedEmail) return;

    // Validation email simple
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Format d'email invalide");
      return;
    }

    if (config.email_recipients.includes(trimmedEmail)) {
      toast.error("Cet email est déjà dans la liste");
      return;
    }

    setConfig({
      ...config,
      email_recipients: [...config.email_recipients, trimmedEmail]
    });
    setEmailInput("");
    toast.success("Email ajouté");
  };

  // Retirer un email
  const handleRemoveEmail = (email: string) => {
    setConfig({
      ...config,
      email_recipients: config.email_recipients.filter(e => e !== email)
    });
    toast.success("Email retiré");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl tracking-tight">Gestion des notifications</h2>
          <p className="text-muted-foreground">
            Configurez les alertes automatiques et les envois d'emails
          </p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={loading}
          className="shadow-3d-strong hover:glow-effect-strong"
        >
          {loading ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <SettingsIcon className="mr-2 h-4 w-4" />
              </motion.div>
              Sauvegarde...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Sauvegarder
            </>
          )}
        </Button>
      </div>

      {/* ALERTES VÉHICULES */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                <Bell className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Alertes Véhicules</h3>
                <p className="text-sm text-muted-foreground">
                  Configuration des notifications liées aux véhicules
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Contrôle Technique */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">Contrôle Technique</Label>
                    <Switch
                      checked={config.ct_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, ct_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte avant l'échéance du contrôle technique
                  </p>
                </div>
                {config.ct_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.ct_days_before}
                      onChange={(e) => setConfig({ ...config, ct_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* Visite Périodique */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">Visite Périodique (Taxi)</Label>
                    <Switch
                      checked={config.visite_periodique_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, visite_periodique_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte pour les véhicules taxi
                  </p>
                </div>
                {config.visite_periodique_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.visite_periodique_days_before}
                      onChange={(e) => setConfig({ ...config, visite_periodique_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* Vidange */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🛢️ Vidange</Label>
                    <Switch
                      checked={config.vidange_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, vidange_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte basée sur le kilométrage
                  </p>
                </div>
                {config.vidange_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.vidange_km_before}
                      onChange={(e) => setConfig({ ...config, vidange_km_before: parseInt(e.target.value) || 5000 })}
                      className="w-24"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">km avant</span>
                  </div>
                )}
              </div>

              {/* Distribution */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">⚙️ Distribution</Label>
                    <Switch
                      checked={config.distribution_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, distribution_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte pour le changement de distribution
                  </p>
                </div>
                {config.distribution_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.distribution_km_before}
                      onChange={(e) => setConfig({ ...config, distribution_km_before: parseInt(e.target.value) || 40000 })}
                      className="w-24"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">km avant</span>
                  </div>
                )}
              </div>

              {/* Courroie */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🔗 Courroie Accessoires</Label>
                    <Switch
                      checked={config.courroie_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, courroie_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte pour le changement de courroie
                  </p>
                </div>
                {config.courroie_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.courroie_km_before}
                      onChange={(e) => setConfig({ ...config, courroie_km_before: parseInt(e.target.value) || 20000 })}
                      className="w-24"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">km avant</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </Card3D>
      </motion.div>

      {/* ALERTES CHAUFFEURS */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                <Bell className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Alertes Chauffeurs</h3>
                <p className="text-sm text-muted-foreground">
                  Configuration des notifications liées aux chauffeurs
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Anniversaires */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🎂 Anniversaires</Label>
                    <Switch
                      checked={config.birthday_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, birthday_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Rappel avant les anniversaires
                  </p>
                </div>
                {config.birthday_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.birthday_days_before}
                      onChange={(e) => setConfig({ ...config, birthday_days_before: parseInt(e.target.value) || 7 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* Visite Médicale */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🏥 Visite Médicale</Label>
                    <Switch
                      checked={config.visite_medicale_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, visite_medicale_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Alerte avant expiration
                  </p>
                </div>
                {config.visite_medicale_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.visite_medicale_days_before}
                      onChange={(e) => setConfig({ ...config, visite_medicale_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* SISTEL */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🚕 SISTEL (Taxi)</Label>
                    <Switch
                      checked={config.sistel_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, sistel_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Carte SISTEL pour chauffeurs de taxi
                  </p>
                </div>
                {config.sistel_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.sistel_days_before}
                      onChange={(e) => setConfig({ ...config, sistel_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* FCO */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">📋 FCO</Label>
                    <Switch
                      checked={config.fco_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, fco_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Formation Continue Obligatoire
                  </p>
                </div>
                {config.fco_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.fco_days_before}
                      onChange={(e) => setConfig({ ...config, fco_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>

              {/* Carte Pro */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Label className="text-base font-medium">🪪 Carte Professionnelle</Label>
                    <Switch
                      checked={config.carte_pro_enabled}
                      onCheckedChange={(checked) => setConfig({ ...config, carte_pro_enabled: checked })}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Carte professionnelle de chauffeur
                  </p>
                </div>
                {config.carte_pro_enabled && (
                  <div className="flex items-center gap-2 ml-4">
                    <Input
                      type="number"
                      value={config.carte_pro_days_before}
                      onChange={(e) => setConfig({ ...config, carte_pro_days_before: parseInt(e.target.value) || 30 })}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground whitespace-nowrap">jours avant</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </Card3D>
      </motion.div>

      {/* ENVOI D'EMAILS */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card3D>
          <Card className="p-6 shadow-3d-strong border-2 glass-morphism">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Envoi d'emails</h3>
                <p className="text-sm text-muted-foreground">
                  Recevez les alertes par email
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Activer les emails */}
              <div className="flex items-center justify-between p-4 rounded-lg bg-background/50 border">
                <div>
                  <Label className="text-base font-medium">Activer l'envoi d'emails</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Envoyer les notifications par email aux destinataires configurés
                  </p>
                </div>
                <Switch
                  checked={config.email_enabled}
                  onCheckedChange={(checked) => setConfig({ ...config, email_enabled: checked })}
                />
              </div>

              {config.email_enabled && (
                <>
                  {/* Ajouter un email */}
                  <div className="space-y-2">
                    <Label htmlFor="email-input">Ajouter un destinataire</Label>
                    <div className="flex gap-2">
                      <Input
                        id="email-input"
                        type="email"
                        placeholder="exemple@domaine.fr"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddEmail()}
                        className="flex-1"
                      />
                      <Button onClick={handleAddEmail}>
                        Ajouter
                      </Button>
                    </div>
                  </div>

                  {/* Liste des emails */}
                  {config.email_recipients.length > 0 && (
                    <div className="space-y-2">
                      <Label>Destinataires configurés ({config.email_recipients.length})</Label>
                      <div className="space-y-2">
                        {config.email_recipients.map((email, index) => (
                          <motion.div
                            key={email}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-3 rounded-lg bg-background/50 border"
                          >
                            <span className="text-sm">{email}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleRemoveEmail(email)}
                            >
                              Retirer
                            </Button>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {config.email_recipients.length === 0 && (
                    <div className="text-center p-8 rounded-lg bg-background/50 border border-dashed">
                      <Mail className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                      <p className="text-sm text-muted-foreground">
                        Aucun destinataire configuré
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Ajoutez des adresses email ci-dessus
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}
