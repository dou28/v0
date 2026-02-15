import { useState } from "react";
import { motion } from "motion/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";
import { Loader2, Key, Eye, EyeOff } from "lucide-react";
import { Card3D } from "./Card3D";
import { toast } from "sonner";

interface UpdatePasswordPageProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function UpdatePasswordPage({ onSuccess, onCancel }: UpdatePasswordPageProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères");
      setIsLoading(false);
      return;
    }

    setTimeout(() => {
      toast.success("Mot de passe mis à jour avec succès");
      onSuccess();
      setIsLoading(false);
    }, 1500);
  };

  // Détecter Android pour ajuster le layout
  const isAndroid = typeof window !== 'undefined' && (
    (window as any).Capacitor?.getPlatform() === 'android' ||
    /android/i.test(navigator.userAgent)
  );

  return (
    <div 
      className={`flex w-full items-center justify-center p-4 relative overflow-x-hidden ${isAndroid ? 'min-h-screen' : 'h-screen overflow-hidden'}`}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        overflowY: isAndroid ? 'visible' : 'hidden'
      }}
    >
      {/* Fond animé */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-primary/5 to-secondary/10">
        <div className="absolute inset-0">
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-3 h-3 bg-primary/20 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.3, 0.6, 0.3],
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2,
              }}
            />
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.8, rotateY: -30 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ duration: 0.8, type: "spring" }}
        className="w-full max-w-md relative z-10"
      >
        <Card3D intensity="high">
          <Card className="shadow-3d-strong glass-morphism border-2">
            <CardHeader className="space-y-1 text-center">
              <motion.div
                className="mx-auto mb-4 p-4 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-lg"
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Key className="h-8 w-8 text-white" />
              </motion.div>
              <CardTitle className="text-3xl tracking-tight">
                Nouveau mot de passe
              </CardTitle>
              <CardDescription>
                Entrez votre nouveau mot de passe pour accéder à votre compte
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Alert variant="destructive" className="border-2">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  </motion.div>
                )}

                <motion.div
                  className="space-y-2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Label htmlFor="password">Nouveau mot de passe</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="shadow-3d-strong pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Minimum 6 caractères
                  </p>
                </motion.div>

                <motion.div
                  className="space-y-2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirm ? "text" : "password"}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="shadow-3d-strong pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowConfirm(!showConfirm)}
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </motion.div>

                {password && confirmPassword && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-sm"
                  >
                    {password === confirmPassword ? (
                      <p className="text-green-500 flex items-center gap-2">
                        ✓ Les mots de passe correspondent
                      </p>
                    ) : (
                      <p className="text-destructive flex items-center gap-2">
                        ✗ Les mots de passe ne correspondent pas
                      </p>
                    )}
                  </motion.div>
                )}
              </CardContent>

              <CardFooter>
                <motion.div
                  className="w-full"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    className="w-full shadow-3d-strong hover:glow-effect-strong transition-all duration-300"
                    type="submit"
                    disabled={isLoading}
                  >
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Mettre à jour le mot de passe
                  </Button>
                </motion.div>
              </CardFooter>
            </form>
          </Card>
        </Card3D>
      </motion.div>
    </div>
  );
}
