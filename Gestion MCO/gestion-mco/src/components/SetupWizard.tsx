import { useState } from "react";
import { motion } from "motion/react";
import { Card } from "./ui/card";
import { Card3D } from "./Card3D";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Shield, User, Mail, Lock, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { projectId, publicAnonKey } from "../utils/supabase/info";

interface SetupWizardProps {
  onComplete: () => void;
  onBackToLogin?: () => void;
}

export function SetupWizard({ onComplete, onBackToLogin }: SetupWizardProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPromoteOption, setShowPromoteOption] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    setShowPromoteOption(false); // Reset l'option si l'utilisateur modifie
  };

  const handlePromoteToAdmin = async () => {
    setLoading(true);
    
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/users/make-admin-by-email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            email: formData.email,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erreur lors de la promotion");
      }

      toast.success(`✅ ${formData.email} est maintenant administrateur !`);
      setStep(3);
      
      // Rediriger vers la page de connexion après 2 secondes
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (error) {
      console.error("Error promoting user:", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la promotion");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      toast.error("Tous les champs sont requis");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Le mot de passe doit contenir au moins 6 caractères");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    setLoading(true);

    try {
      // Créer l'utilisateur admin via l'API
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/setup/create-admin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        // Si l'utilisateur existe déjà, proposer de le promouvoir
        if (result.error && result.error.includes("already been registered")) {
          setShowPromoteOption(true);
          toast.error("Cet email est déjà utilisé. Voulez-vous promouvoir cet utilisateur en admin ?");
          setLoading(false);
          return;
        }
        throw new Error(result.error || "Erreur lors de la création de l'admin");
      }

      toast.success("✅ Compte administrateur créé avec succès !");
      setStep(3);
      
      // Rediriger vers la page de connexion après 2 secondes
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (error) {
      console.error("Error creating admin:", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <Card3D>
          <Card className="p-8 glass-card">
            {/* Header */}
            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", duration: 0.5 }}
                className="inline-flex p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-4 shadow-3d-strong"
              >
                <Shield className="h-8 w-8 text-white" />
              </motion.div>
              <h1 className="text-2xl font-bold mb-2">Configuration initiale</h1>
              <p className="text-sm text-muted-foreground">
                Créez votre compte administrateur
              </p>
              
              {/* Lien retour au login */}
              {onBackToLogin && (
                <button
                  onClick={onBackToLogin}
                  className="mt-3 text-xs text-primary hover:underline"
                >
                  J'ai déjà un compte - Se connecter
                </button>
              )}
            </div>

            {/* Step 1: Bienvenue */}
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <p className="text-sm">
                      👋 <strong>Bienvenue dans FleetManager Pro !</strong>
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Aucun compte n'existe encore. Commençons par créer votre compte
                      administrateur.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Accès complet</p>
                        <p className="text-xs text-muted-foreground">
                          Gérez utilisateurs, organisations et véhicules
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Sécurisé</p>
                        <p className="text-xs text-muted-foreground">
                          Authentification Supabase avec permissions
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Moderne</p>
                        <p className="text-xs text-muted-foreground">
                          Interface 3D avec design glassmorphism
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => setStep(2)}
                  className="w-full shadow-3d-strong"
                >
                  Créer mon compte admin
                </Button>
              </motion.div>
            )}

            {/* Step 2: Formulaire */}
            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="name">
                    <User className="inline h-4 w-4 mr-1" />
                    Nom complet
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">
                    <Mail className="inline h-4 w-4 mr-1" />
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">
                    <Lock className="inline h-4 w-4 mr-1" />
                    Mot de passe
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    disabled={loading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Minimum 6 caractères
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">
                    <Lock className="inline h-4 w-4 mr-1" />
                    Confirmer le mot de passe
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="•••���••••"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange("confirmPassword", e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                    disabled={loading}
                    className="flex-1"
                  >
                    Retour
                  </Button>
                  <Button
                    onClick={handleCreateAdmin}
                    disabled={loading}
                    className="flex-1 shadow-3d-strong"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Création...
                      </>
                    ) : (
                      "Créer le compte"
                    )}
                  </Button>
                </div>

                {/* Option de promotion */}
                {showPromoteOption && (
                  <div className="mt-4">
                    <Button
                      onClick={handlePromoteToAdmin}
                      disabled={loading}
                      className="w-full shadow-3d-strong"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Promotion...
                        </>
                      ) : (
                        "Promouvoir en admin"
                      )}
                    </Button>
                  </div>
                )}
              </motion.div>
            )}

            {/* Step 3: Succès */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-6"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", delay: 0.2 }}
                  className="inline-flex p-4 bg-green-500/10 border-2 border-green-500/20 rounded-full"
                >
                  <CheckCircle2 className="h-12 w-12 text-green-500" />
                </motion.div>

                <div>
                  <h2 className="text-xl font-bold mb-2">Compte créé !</h2>
                  <p className="text-sm text-muted-foreground">
                    Votre compte administrateur a été créé avec succès.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <p className="text-sm">
                    <strong>📧 Email :</strong> {formData.email}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Vous allez être redirigé vers la page de connexion...
                  </p>
                </div>
              </motion.div>
            )}
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}