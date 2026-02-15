import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Navigation, Lock, User, Eye, EyeOff, ExternalLink, Copy, Check, Hash } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";

export function QuartixView() {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  const credentials = {
    clientId: "MARCHAND CO",
    username: "admin",
    password: "Emma121068"
  };

  const handleCopyField = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(`${field} copié !`, {
        description: `Valeur: ${value}`
      });
      console.log(`✅ Copié: ${field} = ${value}`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('❌ Erreur copie:', error);
      toast.error(`Erreur lors de la copie de ${field}`, {
        description: `Sélectionnez le champ manuellement`
      });
    }
  };

  const handleOpenQuartix = () => {
    window.open('https://trackingfr.quartix.com/', '_blank');
    toast.success('Quartix ouvert dans votre navigateur', {
      description: 'Copiez les identifiants affichés ci-dessous'
    });
  };

  return (
    <div className="h-full flex flex-col items-center justify-center space-y-8 p-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-3xl"
      >
        <Card className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-0 shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-3 text-4xl">
              <Navigation className="h-12 w-12" />
              QUARTIX - Suivi GPS en Temps Réel
            </CardTitle>
          </CardHeader>
        </Card>
      </motion.div>

      {/* Instructions */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="w-full max-w-3xl"
      >
        <Card className="bg-gradient-to-br from-blue-900/90 to-purple-900/90 backdrop-blur border-blue-500/50 shadow-2xl">
          <CardContent className="pt-6">
            <div className="text-center space-y-3">
              <h3 className="text-2xl font-bold text-blue-200">
                📋 Instructions
              </h3>
              <p className="text-lg text-blue-100">
                1. Cliquez sur le bouton <strong>"Ouvrir Quartix"</strong> ci-dessous
              </p>
              <p className="text-lg text-blue-100">
                2. Copiez les identifiants affichés (cliquez sur 
                <Copy className="inline h-4 w-4 mx-1" /> 
                ou sélectionnez le texte)
              </p>
              <p className="text-lg text-blue-100">
                3. Collez-les dans la page Quartix
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Identifiants - GROS ET LISIBLES */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="w-full max-w-3xl"
      >
        <Card className="bg-slate-800/95 backdrop-blur border-purple-500/50 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-white text-center text-3xl flex items-center justify-center gap-3">
              <Lock className="h-8 w-8 text-purple-400" />
              Vos Identifiants Quartix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* ID Client */}
            <div className="bg-gradient-to-br from-purple-900/50 to-indigo-900/50 p-6 rounded-xl border-2 border-purple-500/30">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-purple-300 text-xl flex items-center gap-2">
                  <Hash className="h-6 w-6" />
                  ID Client
                </Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopyField('ID Client', credentials.clientId)}
                  className="text-purple-300 hover:text-white hover:bg-purple-700"
                >
                  {copiedField === 'ID Client' ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                </Button>
              </div>
              <Input
                value={credentials.clientId}
                readOnly
                className="text-4xl font-bold text-center bg-white/10 text-white border-purple-400/50 h-20 cursor-pointer"
                onClick={(e) => e.currentTarget.select()}
              />
            </div>

            {/* Username */}
            <div className="bg-gradient-to-br from-blue-900/50 to-purple-900/50 p-6 rounded-xl border-2 border-blue-500/30">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-blue-300 text-xl flex items-center gap-2">
                  <User className="h-6 w-6" />
                  Nom d'utilisateur
                </Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopyField('Username', credentials.username)}
                  className="text-blue-300 hover:text-white hover:bg-blue-700"
                >
                  {copiedField === 'Username' ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                </Button>
              </div>
              <Input
                value={credentials.username}
                readOnly
                className="text-4xl font-bold text-center bg-white/10 text-white border-blue-400/50 h-20 cursor-pointer"
                onClick={(e) => e.currentTarget.select()}
              />
            </div>

            {/* Password */}
            <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 p-6 rounded-xl border-2 border-indigo-500/30">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-indigo-300 text-xl flex items-center gap-2">
                  <Lock className="h-6 w-6" />
                  Mot de passe
                </Label>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-indigo-300 hover:text-white hover:bg-indigo-700"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopyField('Mot de passe', credentials.password)}
                    className="text-indigo-300 hover:text-white hover:bg-indigo-700"
                  >
                    {copiedField === 'Mot de passe' ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Copy className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </div>
              <Input
                type={showPassword ? "text" : "password"}
                value={credentials.password}
                readOnly
                className="text-4xl font-bold text-center bg-white/10 text-white border-indigo-400/50 h-20 cursor-pointer"
                onClick={(e) => e.currentTarget.select()}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bouton Ouvrir Quartix */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="w-full max-w-3xl"
      >
        <Button
          onClick={handleOpenQuartix}
          className="w-full h-24 text-2xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-2xl hover:shadow-green-500/50 transition-all duration-300"
        >
          <ExternalLink className="mr-4 h-10 w-10" />
          Ouvrir QUARTIX dans mon navigateur
        </Button>
      </motion.div>

      {/* Info supplémentaire */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="text-center text-gray-400 text-sm max-w-2xl"
      >
        <p>
          💡 <strong>Astuce :</strong> Cliquez sur un champ pour le sélectionner automatiquement,
          <br />
          ou utilisez les boutons 
          <Copy className="inline h-4 w-4 mx-1" /> 
          pour copier dans le presse-papiers.
        </p>
      </motion.div>
    </div>
  );
}
