import { useState } from "react";
import { motion } from "motion/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";
import { Loader2, UserPlus, AlertCircle, Building2 } from "lucide-react";
import { Card3D } from "./Card3D";
import { AnimatedBackground } from "./AnimatedBackground";
import { toast } from "sonner";
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface FirstUserSetupProps {
  onComplete: (data: { email: string; password: string; name: string }) => void;
}

export function FirstUserSetup({ onComplete }: FirstUserSetupProps) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Étape 1 : Info administrateur
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  // Étape 2 : Première organisation
  const [orgName, setOrgName] = useState("");
  const [orgDescription, setOrgDescription] = useState("");

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Créer l'administrateur
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-9031a145/setup/create-admin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            email: adminEmail,
            password: adminPassword,
            name: adminName,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erreur lors de la création de l'administrateur");
      }

      const result = await response.json();
      console.log("✅ Admin created:", result);

      toast.success("Administrateur créé avec succès !");
      setStep(2);
    } catch (err) {
      console.error("Error creating admin:", err);
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      toast.error("Erreur lors de la création");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Simplement terminer le setup - l'admin a déjà été créé
      toast.success("Configuration terminée !");
      toast.info("Veuillez vous connecter avec vos identifiants");
      onComplete({
        email: adminEmail,
        password: adminPassword,
        name: adminName
      });
    } catch (err) {
      console.error("Error completing setup:", err);
      setError(err instanceof Error ? err.message : "Une erreur est survenue");
      toast.error("Erreur lors de la finalisation");
    } finally {
      setIsLoading(false);
    }
  };

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div 
      className={`flex items-center justify-center p-4 relative overflow-x-hidden ${isAndroid ? '' : 'overflow-hidden'}`}
      style={{
        position: isAndroid ? 'relative' : 'fixed',
        top: isAndroid ? 'auto' : 0,
        left: isAndroid ? 'auto' : 0,
        width: '100%',
        height: isAndroid ? 'auto' : '100vh',
        minHeight: isAndroid ? '100vh' : '100vh',
        margin: 0,
        padding: isAndroid ? '24px 16px' : 0,
        overflowX: 'hidden',
        overflowY: isAndroid ? 'visible' : 'hidden',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y'
      }}
    >
      <AnimatedBackground />

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg relative z-10"
      >
        <Card3D intensity="medium">
          <Card className="shadow-2xl border-2">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 p-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg w-fit">
                {step === 1 ? (
                  <UserPlus className="h-8 w-8 text-white" />
                ) : (
                  <Building2 className="h-8 w-8 text-white" />
                )}
              </div>
              <CardTitle className="text-2xl">
                {step === 1 ? "Création du compte administrateur" : "Première organisation"}
              </CardTitle>
              <CardDescription>
                {step === 1
                  ? "Créez le premier compte administrateur pour démarrer"
                  : "Créez votre première organisation"}
              </CardDescription>
            </CardHeader>

            {step === 1 ? (
              <form onSubmit={handleCreateAdmin}>
                <CardContent className="space-y-4">
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="name">Nom complet</Label>
                    <Input
                      id="name"
                      placeholder="Jean Dupont"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@exemple.com"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Mot de passe</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Minimum 6 caractères"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      required
                      minLength={6}
                      disabled={isLoading}
                    />
                  </div>
                </CardContent>

                <CardFooter>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Créer l'administrateur
                  </Button>
                </CardFooter>
              </form>
            ) : (
              <form onSubmit={handleCreateOrganization}>
                <CardContent className="space-y-4">
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="orgName">Nom de l'organisation</Label>
                    <Input
                      id="orgName"
                      placeholder="Mon Entreprise"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="orgDesc">Description (optionnel)</Label>
                    <Input
                      id="orgDesc"
                      placeholder="Description de votre organisation"
                      value={orgDescription}
                      onChange={(e) => setOrgDescription(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </CardContent>

                <CardFooter className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                    disabled={isLoading}
                  >
                    Retour
                  </Button>
                  <Button type="submit" className="flex-1" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Terminer la configuration
                  </Button>
                </CardFooter>
              </form>
            )}
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}