import { useState } from "react";
import { motion } from "motion/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "./ui/card";
import { Alert, AlertDescription } from "./ui/alert";
import { Loader2, Mail, ArrowLeft } from "lucide-react";
import { Card3D } from "./Card3D";
import { toast } from "sonner";

interface ForgotPasswordPageProps {
  onBack: () => void;
}

export function ForgotPasswordPage({ onBack }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      setSent(true);
      toast.success("Email de réinitialisation envoyé");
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
      <div className="absolute inset-0 bg-gradient-to-br from-background via-primary/5 to-secondary/10" />

      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <Card3D intensity="high">
          <Card className="shadow-3d-strong glass-morphism border-2">
            <CardHeader className="space-y-1 text-center">
              <motion.div
                className="mx-auto mb-4 p-4 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl shadow-lg"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Mail className="h-8 w-8 text-white" />
              </motion.div>
              <CardTitle className="text-3xl tracking-tight">
                Mot de passe oublié ?
              </CardTitle>
              <CardDescription>
                {sent
                  ? "Vérifiez votre boîte mail"
                  : "Entrez votre email pour recevoir un lien de réinitialisation"}
              </CardDescription>
            </CardHeader>

            {sent ? (
              <CardContent className="text-center space-y-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5 }}
                >
                  <div className="mx-auto w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                    <div className="text-4xl">✓</div>
                  </div>
                </motion.div>
                <p className="text-sm text-muted-foreground">
                  Un email de réinitialisation a été envoyé à <strong>{email}</strong>
                </p>
                <Button
                  variant="outline"
                  onClick={onBack}
                  className="w-full shadow-3d-strong"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Retour à la connexion
                </Button>
              </CardContent>
            ) : (
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="nom@entreprise.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="shadow-3d-strong"
                    />
                  </div>
                </CardContent>

                <CardFooter className="flex flex-col gap-2">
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
                      Envoyer le lien
                    </Button>
                  </motion.div>
                  <Button
                    variant="ghost"
                    onClick={onBack}
                    className="w-full"
                    type="button"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Retour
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
